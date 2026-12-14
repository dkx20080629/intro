# Ken｜個人簡歷網站（Single Page Portfolio）

🌐 **線上網站（GitHub Pages）**：[https://dkx20080629.github.io/intro/](https://dkx20080629.github.io/intro/)

## 專案簡介
本專案為單頁式個人簡歷與作品集網站，以純 HTML、CSS 與 JavaScript 建置，支援桌機與手機版（寬度 `< 600px`）響應式排版，完整呈現個人資訊、技能專長、國中至大一的學習與競賽經歷，以及代表專案作品。

## 網站區塊與功能特色
- **個人資訊與聯絡方式**：呈現姓名、個人頭像、簡介、Email 與 GitHub 連結。
- **技能專長（`#skills`）**：以進度條與文字說明呈現 Python、YOLO / Jetson Nano、HTML / CSS、Git / GitHub 與演算法／團隊溝通能力。
- **學習與經歷時間軸（`#experience`）**：以垂直時間軸記錄輔仁大學（大一）、中和高中（CPE Guide 開發、FRC 機器人比賽、學科能力競賽）與國中階段經歷。
- **專案作品集（`#projects`）**：以響應式卡片網格展示 FRC 機器人視覺辨識系統（YOLO + Jetson Nano）、二階魔術方塊 Python 求解程式、以及 CPE Guide 教材網站，每件作品皆含簡介、角色分工與相關圖片或連結。
- **互動與響應式設計**：
  - 導覽列支援錨點平滑捲動與 Scroll Spy（自動高亮目前瀏覽區塊）
  - 卡片與按鈕 hover 過場動畫、捲動淡入進場動畫及「回到頂端」懸浮按鈕
  - 透過 `<meta name="viewport" content="width=device-width, initial-scale=1.0">` 與 CSS Media Query 確保手機版單欄清晰可讀

## A/B 版本實驗說明（Skills 技能展示區）
針對技能展示區（`#skills`）分別在兩個獨立分支實作了兩種設計方案並各自建立 Pull Request：

| 版本 | 分支名稱 | 設計形式 | 狀態 |
| --- | --- | --- | --- |
| **版本 A** | `feature/skills-bars` | 進度條版（雙欄卡片 + 百分比進度條 + 技能補充說明） | **已採用（Merged 至 `main`）** |
| **版本 B** | `feature/skills-tags` | 標籤雲版（CSS Grid 膠囊標籤 + hover 放大動畫） | **未採用（保留未合併 / 關閉）** |

- **採用版本 A（進度條版）的原因**：
  1. 能透過進度條與百分比直覺呈現不同技術的熟練程度差異（例如 Python、YOLO / Jetson Nano 與前端切版的相對比重），資訊層次更清楚。
  2. 每張進度條卡片下方附有簡短的實際應用說明，能與下方的 FRC、魔方求解器與 CPE Guide 作品自然呼應，視覺風格也與經歷時間軸和作品集卡片一致。
- **未採用版本 B（標籤雲版）的原因**：
  1. 標籤雲雖然精簡活潑、hover 放大效果明顯，但較難一眼看出各技能之間的熟悉度強弱與實際應用脈絡。
  2. 在手機版單欄排列時，較多組膠囊標籤會拉長整體捲動高度，相較之下版本 A 的資訊密度與閱讀效率更適合個人履歷情境。

---

## 版本回復紀錄（`git revert`）
我在這次作業中使用 `git revert` 回復某個 commit（`bea0748`：`style: test experimental red accent theme`，對應回復紀錄為 `3581387`），原因是原本嘗試在 `style.css` 將網站主色改為高對比紅色系做視覺實驗，實際預覽後發現紅色對比過於刺眼，與原本清爽專業的靛藍風格及頭像配色不協調，容易造成閱讀疲勞；為了在不破壞既有 Git 歷史紀錄的前提下安全還原配色，因此使用 `git revert` 產生反向抵銷 commit 回復至原本的靛藍配色。
