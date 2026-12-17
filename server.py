"""GEO Radar 的可选本地服务。Python 3.10+，只依赖标准库。"""
import http.client
import ipaddress
import json
import re
import socket
import ssl
import sys
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, urljoin, urlunsplit, quote

HERE = Path(__file__).resolve().parent
AGENT = "GEORadar"
MAX_SIZE = 3 * 1024 * 1024
REDIRECTS = (301, 302, 303, 307, 308)


class AuditError(Exception):
    pass


def target(url):
    """限制为公网标准端口，每次跳转都重新校验。"""
    if not url or len(url) > 2048 or re.search(r'[\x00-\x20\\\x7f]', url):
        raise AuditError("请填写完整网址，去掉空格或特殊字符。")
    p = urlsplit(url)
    if p.scheme not in ("http", "https") or not p.hostname or p.username is not None:
        raise AuditError("仅支持公开的 http 或 https 网址，不支持登录信息。")
    host = p.hostname.encode("idna").decode("ascii").lower()
    port = 443 if p.scheme == "https" else 80
    if p.port not in (None, port) or not re.fullmatch(r"[a-z0-9.:_-]+", host):
        raise AuditError("请使用公开网站的默认端口。")
    authority = "[" + host + "]" if ":" in host else host
    path = quote(p.path or "/", safe="/:@!$&'()*+,;=-._~%")
    query = quote(p.query, safe="/?:@!$&'()*+,;=-._~%")
    return urlsplit(urlunsplit((p.scheme, authority, path, query, "")))


def resolve(host, port):
    ips = []
    for row in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM):
        ip = ipaddress.ip_address(row[4][0])
        if (not ip.is_global or ip.is_multicast or ip.is_reserved or ip.is_loopback
                or ip.is_link_local or (ip.version == 6 and (ip.ipv4_mapped or ip.sixtofour
                or ip in ipaddress.ip_network("64:ff9b::/96")))):
            raise AuditError("仅支持公开网站，不能访问本机或内网地址。")
        ips.append(str(ip))
    if not ips:
        raise AuditError("未找到公网地址。")
    return sorted(set(ips), key=lambda s: ":" in s)


def request(p, deadline, max_size):
    port = 443 if p.scheme == "https" else 80
    ips = resolve(p.hostname, port)
    timeout = min(8, deadline - time.monotonic())
    if timeout <= 0:
        raise TimeoutError
    # 连接锁定已验证的 IP，TLS 证书和 Host 仍使用原始域名。
    cls = http.client.HTTPSConnection if p.scheme == "https" else http.client.HTTPConnection
    conn = cls(p.hostname, timeout=timeout)
    conn._create_connection = lambda addr, *a, **kw: socket.create_connection((ips[0], port), timeout)
    try:
        conn.request("GET", p.path + ("?" + p.query if p.query else ""),
                     headers={"User-Agent": AGENT + "/1.0 (manual single-page review)",
                              "Accept": "text/html,application/xhtml+xml,text/plain;q=0.8",
                              "Accept-Encoding": "identity", "Connection": "close"})
        res = conn.getresponse()
        if res.status != 200:
            return res.status, res.headers, ""
        if res.getheader("Content-Encoding", "identity").lower() != "identity":
            raise AuditError("收到压缩内容，请改用粘贴模式。")
        raw = bytearray()
        while len(raw) <= max_size:
            if time.monotonic() >= deadline:
                raise TimeoutError
            block = res.read1(65536)
            if not block:
                break
            raw.extend(block)
        if len(raw) > max_size:
            raise AuditError("内容过大，请改用粘贴模式。")
        charset = res.headers.get_content_charset()
        if not charset:
            found = re.search(br'charset\s*=\s*["\']?([\w.-]+)', raw[:3000], re.I)
            charset = found.group(1).decode("ascii") if found else "utf-8-sig"
        if charset.lower() in ("gb2312", "gbk"):
            charset = "gb18030"
        try:
            data = raw.decode(charset, "replace")
        except (LookupError, UnicodeError):
            data = raw.decode("utf-8", "replace")
        return res.status, res.headers, data
    finally:
        conn.close()


def robots_rule(content, agent, path):
    """常见 robots 规则的近似匹配，分组、通配符、最长路径优先。"""
    groups, names, rules = [], [], []
    for line in content.lstrip("\ufeff").splitlines():
        key, sep, value = line.split("#", 1)[0].partition(":")
        if not sep:
            continue
        key, value = key.strip().lower(), value.strip()
        if key == "user-agent":
            if rules:
                groups.append((names, rules))
                names, rules = [], []
            names.append(value.lower())
        elif key in ("allow", "disallow") and names:
            rules.append((key, value))
    groups.append((names, rules))
    selected = [r for n, r in groups if agent.lower() in n] or [r for n, r in groups if "*" in n]
    best = (-1, True, "")
    for rules in selected:
        for key, pattern in rules:
            if not pattern:
                continue
            end = pattern.endswith("$")
            parts = (pattern[:-1] if end else pattern).split("*")
            rest, matched = path, True
            for i, part in enumerate(parts):
                if i == 0:
                    matched = rest.startswith(part)
                    rest = rest[len(part):]
                elif end and i == len(parts) - 1:
                    matched = rest.endswith(part)
                else:
                    pos = rest.find(part)
                    matched = pos >= 0
                    rest = rest[pos + len(part):]
                if not matched:
                    break
            if end and len(parts) == 1 and rest:
                matched = False
            if matched:
                best = max(best, (sum(map(len, parts)), key == "allow", key + ": " + pattern))
    return {"allow": best[1], "rule": best[2] or "未命中限制"}


def policy(p, deadline):
    rp = target(urljoin(p.geturl(), "/robots.txt"))
    for _ in range(4):
        status, headers, body = request(rp, deadline, 512 * 1024)
        if status not in REDIRECTS:
            break
        rp = target(urljoin(rp.geturl(), headers.get("Location", "")))
    if status in (404, 410):
        return {"status": status, "agents": {}, "sitemaps": 0}
    if status != 200 or re.search(r"<(?:!doctype|html|body)\b", body[:1000], re.I):
        raise AuditError(f"无法确认 robots.txt 规则（HTTP {status}），已停止，请改用粘贴模式。")
    path = p.path + ("?" + p.query if p.query else "")
    agents = {a: robots_rule(body, a, path) for a in (AGENT, "OAI-SearchBot", "Googlebot", "GPTBot")}
    if not agents[AGENT]["allow"]:
        raise AuditError("网站 robots.txt 限制了本工具访问该路径，已停止。")
    return {"status": status, "agents": agents, "sitemaps": len(re.findall(r"(?im)^\s*sitemap:\s*\S+", body))}


def inspect_page(url):
    deadline = time.monotonic() + 22
    p = target(url)
    for _ in range(5):
        rules = policy(p, deadline)
        status, headers, body = request(p, deadline, MAX_SIZE)
        if status in REDIRECTS:
            p = target(urljoin(p.geturl(), headers.get("Location", "")))
            continue
        if status != 200:
            raise AuditError(f"网页返回 HTTP {status}，请核对链接或粘贴你有权使用的网页内容。")
        if headers.get_content_type() not in ("text/html", "application/xhtml+xml"):
            raise AuditError("链接没有返回 HTML，请使用网页链接。")
        return {"html": body, "url": p.geturl(), "status": status, "robots": rules,
                "xrobots": ", ".join(headers.get_all("X-Robots-Tag", []))}
    raise AuditError("跳转次数过多，请使用最终页面地址。")


class LocalHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_data(self, code, body, mime="application/json"):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") != self.server.authority or self.path not in ("/","/index.html","/demo.html","/app.js","/style.css","/engine.js","/data.js"):
            return self.send_data(404, {})
        name = self.path[1:] or "index.html"
        mime = {".css":"text/css", ".js":"text/javascript", ".html":"text/html"}
        self.send_data(200, (HERE / name).read_bytes(), mime[Path(name).suffix])

    def do_POST(self):
        if (self.headers.get("Host") != self.server.authority or self.path != "/audit"
                or self.headers.get("Origin") != "http://" + self.server.authority
                or self.headers.get("Content-Type") != "application/json"
                or self.headers.get("X-GEO-Lens") != "audit"):
            return self.send_data(403, {"error": "请通过本地启动器打开工具。"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size < 10000:
                raise AuditError("网址过长。")
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict) or not isinstance(data.get("url"), str):
                raise AuditError("请提供有效网址。")
            output = inspect_page(data["url"].strip())
        except AuditError as err:
            return self.send_data(400, {"error": str(err)})
        except (ValueError, UnicodeError):
            return self.send_data(400, {"error": "网址格式不正确。"})
        except (TimeoutError, OSError, ssl.SSLError, http.client.HTTPException):
            return self.send_data(502, {"error": "无法连接目标站点，请检查网络、证书或改用粘贴模式。"})
        self.send_data(200, output)


def make_server(port=0):
    server = ThreadingHTTPServer(("127.0.0.1", port), LocalHandler)
    server.authority = "127.0.0.1:" + str(server.server_port)
    return server


if __name__ == "__main__":
    with make_server() as srv:
        link = "http://" + srv.authority + "/"
        print("GEO Radar |", link, "| Ctrl+C to exit", flush=True)
        if "--no-browser" not in sys.argv:
            webbrowser.open(link)
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            pass
