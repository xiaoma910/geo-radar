# GEO Radar

[简体中文](./README.md) · **English**

GEO Radar helps B2B technology teams improve content for generative engine optimization (GEO). Compare customer questions with your website, internal documents, and third-party articles. Review the passages behind each match, then compare two rounds of AI answers to see how often they mention your brand and cite your website.

**Runs locally · No account or paid API required · Chinese interface**

## Quick start

On the GitHub repository homepage, select **Code → Download ZIP**. Extract the archive and open the appropriate file in Edge or Chrome. Basic analysis runs without Python.

| Goal | Open after extracting the ZIP | Portable build |
| --- | --- | --- |
| Explore a fictional semiconductor company | `demo.html` | `GEO-Radar-Demo.html` |
| Start an empty project with your own data | `index.html` | `GEO-Radar.html` |

The two modes run in separate tabs. The link in the upper right opens the other mode. If you build the portable files yourself, keep both HTML files in the same folder so the links work.

> **Before closing the live analysis tab, select 保存项目 (Save project) to download a JSON file.** Use 载入项目 (Load project) to resume. The browser does not save your progress automatically. CSV reports cannot restore a project.

## Two-minute walkthrough

The demo company 七号星栅半导体, its products, customer questions, web pages, internal records, articles, and AI answers are fictional. All URLs use the reserved `.example` domain. The numbers below illustrate how to interpret the results.

![The fictional QX7100 product pages cover two of four points. Internal records provide leads for the other two.](./preview.png)

1. **Find a gap.** In 内容缺口 (Content gaps), select the first question about measuring sleep power with the QX7100 development kit. The fictional website mentions the kit and its power supply. Expand 内部资料 (Internal documents) to find the test report and test conditions.
2. **Try an edit.** Select 试改后复查 (Check a draft). Edit the temporary text and watch the match count change. Closing the dialog discards the draft. Even if all four points match, an editor still needs to verify the technical claims and permission to publish.
3. **Compare two rounds.** Open AI 可见度 (AI visibility). Each round has four simulated answers. Brand mentions rise from one to three, while two answers cite the website in each round. One follow-up answer also contains a frequency discrepancy worth checking.

[View the simulated answers and comparison](./preview-ai.png)

You can browse, filter, try edits, and export a report. The CSV filename and every data row carry a `DEMO_ONLY` marker. The demo cannot collect pages, import data, or create or save projects.

## Analyze your own data

The live page never loads the demo file `data.js`. New projects start with no questions, documents, or answers. The tool waits for website body text before assessing content gaps. An empty sample shows 暂无数据 (No data). A 0% mention rate means you collected answers and none mentioned the brand.

![The live analysis start page offers a new project or an existing local project file](./preview-live.png)

Select 创建真实项目 (Create live project) and enter the brand name and root domain. Optionally add aliases and a frequency reference table. Enter one `model,frequency` pair per line, using GHz. The tool flags possible discrepancies when a model and frequency appear in the same sentence. Without a reference table, this check stays off.

### 1. Collect customer questions

Start with anonymized conversations from sales, support, or field application engineers (FAEs). Deduplicate by customer before entering counts. Google Search Console queries indicate search intent. Community posts, FAQs, and competitor articles can suggest additional questions. If frequency is unknown, enter 1 and record the source.

Open 客户问题库 → 批量导入 (Question library → Bulk import). Paste one question per line, paste spreadsheet cells, or import a UTF-8 CSV or TSV with headers. The question column also accepts `Query`, `Queries`, `Question`, or `查询`. For all five fields, use the following headers in order for question, source, count, topic filters, and points to check.

```csv
问题,来源,次数,限定主题,要点
```

The tool ignores punctuation and whitespace when merging counts for identical questions from the same source. Importing the same file twice adds the counts again. You can also select 从资料提取 (Extract from documents) and review candidate questions before adding them.

### 2. Import three kinds of evidence

In 资料与采集 (Documents and collection), paste text or select multiple TXT, Markdown, HTML, CSV, or TSV files. Convert PDFs to text first. For CSV, keep the headers below for title, body, type, and URL. The type column accepts `web` for your website, `kb` for internal documents, and `ext` for third-party articles.

```csv
标题,正文,类型,网址
```

A matching type and URL update the existing record. You can also import an English Screaming Frog Internal CSV with fields such as `Address`, `Status Code`, `Title 1`, `Meta Description 1`, and `H1-1`. Rows without body text contribute only to technical checks. Empty or omitted fields may appear missing. Importing local HTML does not check the page's current HTTP status.

### 3. Assess content gaps

GEO Radar splits text into passages and matches each point locally. Separate topic filters with commas. All filters must occur together in the title or in a single passage. Points are matched against body text only. Separate synonyms with `|`, as in `lead time|delivery time`. One match in a source category is enough to mark a point as covered there. The priority score adds the observation count to the fraction of points missing from the website.

| Evidence | Suggested action |
| --- | --- |
| Internal match but no website match | Verify the version and publishing rights, then add evidence you can share |
| Only a third-party article matches | Ask a technical reviewer to verify the claim or arrange an independent test |
| No match in any category | Gather interviews, test reports, or other evidence |

Results cover only the imported sample. Negation, paraphrases, cross-paragraph references, and passages about multiple models can produce misleading matches. Read the excerpts before publishing.

### 4. Record AI answers and repeat the test

Ask each question in a fresh conversation on the target platform. Keep the original answer and its explicit citations. In AI 可见度 (AI visibility), record answers manually or import a CSV. GEO Radar does not send scheduled queries to AI platforms.

Keep the following CSV headers for stage, platform, date, question, answer, and source URLs.

```csv
阶段,平台,日期,问题,回答,来源
```

- Enter `基线` for baseline or `复测` for follow-up. Put complete URLs in `来源`, separated by spaces. Leave it blank when the answer cites no source.
- Include region, model, web access, and interface (web app or API) in the platform name. Use consistent labels across rounds. Duplicate rows count as additional observations.
- The comparison includes only identical question and platform pairs with equal sample sizes in both rounds. Filter by branded or unbranded questions. Mentions use the brand name or an alias. Website citations use explicit links to the root domain or a subdomain. Each answer counts at most once per metric. Both denominators include answers without citations.
- Keep a JSON snapshot of each round. A single change in the metrics cannot establish that a particular edit caused it.

## Optional web collection and privacy

- Batch collection requires Python 3.10+. On Windows, double-click `启动网页采集.bat`. On other systems, run `python server.py`. In the local live analysis page, select 资料与采集 → 批量采集网址 (Documents and collection → Collect URLs). Close the terminal when finished.
- The server listens only on the local machine. Supply up to 15 known public URLs per batch, with a 3 MB limit per page. Collection requests pages and `robots.txt` from the target sites. Respect site access rules. The tool parses static HTML and cannot confirm search engine indexing.
- Live project JSON files carry the `live` marker. The tool accepts valid older user-created projects and rejects legacy demo projects and marked demo data. Source labels distinguish collected pages, imports, and manual entries. Verify third-party material yourself. Keep projects and reports containing source text local and out of public repositories.

## Build and test

Run these commands from the project root. You can skip them if you only want to try the demo.

| Command | Purpose |
| --- | --- |
| `python bundle.py` | Generate `demo.html` and both portable HTML files from `index.html` |
| `node tests.cjs` | Check content matching, frequency checks, and project isolation |
| `node browser-tests.cjs` | Optional. Requires Playwright and Edge. Test exports, loading, desktop and narrow layouts, and regenerate the preview images |

---

[简体中文](./README.md) · **English**
