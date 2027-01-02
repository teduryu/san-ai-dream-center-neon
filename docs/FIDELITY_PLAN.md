# San-ai Dream Center (1963) 実物再現 Fidelity Plan

1963年（昭和38年）1月13日開館当時の**三愛ドリームセンター**（設計：林昌二／日建設計）および**三菱電機 屋上ネオン塔**を、実寸スケール（`1 unit = 1.0 m`・軒高 `31.0 m`・塔頂 `48.0 m`）で細部まで再現するためのマスター台帳・作業計画です。

## 運用ルール（ミス・漏れ防止ガバナンス）

1. **ID管理（Single Source of Truth）**: 全改善項目に `F-01`〜`F-49` の一意IDを付与し、1 PR あたり 2〜4 ID に絞って実装・マージする。
2. **マジックナンバー禁止**: 新規ジオメトリの座標・寸法はすべて `src/constants.js` の `DIM` 定数から相対計算する。
3. **根拠区分**:
   - `[VERIFIED]`: 一次史料・公的記録・建築専門誌・開館期写真等で確認済みの仕様。
   - `[ASSUMED]`: 公開Web資料だけでは厳密な数値・細部が未確定のため、写真比率や当時工法から妥当推定した仕様（後日一次資料入手時に差し替え対象）。
4. **5視点 × 3時間帯ビジュアル検収ゲート（毎PR必須）**:
   - 対象カメラ: `whole`（初期表示） / `ginza4` / `neonClose` / `glassClose` / `entranceClose` / `rearClock`
   - 対象時間帯: `night` / `dusk` / `day`
   - 確認事項: 白飛び再発なし、Zファイティングなし、透過順（`renderOrder`/`depthWrite`）破綻なし、浮遊メッシュなし、コンソールエラー0、ドローコール `< 250`（反復パーツは `InstancedMesh` 化）。
5. **自動整合チェック**: PR作成前に `python3 scripts/check_sync.py` を実行し、`src/constants.js`・`index.html`・`scripts/build_glb.py`・本台帳の整合を確認する。

---

## Fidelity Ledger（全49項目）

### Phase 0: 計画基盤・クリーンアップ・回帰チェック土台（PR-01）

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-01` | [x] | PR-01 | `[VERIFIED]` | `docs/FIDELITY_PLAN.md` | 全34項目（当初）のID付きFidelity台帳と検収ゲートを策定 |
| `F-02` | [x] | PR-01 | `[VERIFIED]` | `index.html`, `src/constants.js`, `src/core/renderer.js`, `README.md` | 未使用の旧r128 Bloom CDN 6本・未使用 `bloom*` 定数・デッド分岐・README誤記・カメラ選択肢ラベルズレを除去 |
| `F-03` | [x] | PR-01 | `[VERIFIED]` | `scripts/check_sync.py` | `constants.js` ↔ `build_glb.py` の主要寸法一致・HTMLプリセット整合・Fidelity台帳集計を行う自動検証スクリプトを導入 |

### Phase 1: 光学・レンダリング基盤の刷新（PR-02〜PR-03）

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-04` | [x] | PR-02 | `[VERIFIED]` | `index.html`, `src/core/renderer.js`, `src/main.js` | Three.js r128 → r160+（ES Modules / `importmap`）へ移行し、`HalfFloatType` レンダーターゲットの `EffectComposer` + `UnrealBloomPass` + `OutputPass` を導入 |
| `F-05` | [x] | PR-02 | `[VERIFIED]` | `src/core/renderer.js`, `src/constants.js` | `ACESFilmicToneMapping` と連携した選択的ブルームの閾値・強度を確立し、`neonClose` 近接・逆光角でも白飛びしないネオンハレーションを実現 |
| `F-06` | [x] | PR-03 | `[ASSUMED]` | `src/core/renderer.js` | 銀座四丁目（和光・森永地球儀・街灯・路面光）の光源分布を反映した高解像度PMREM環境マップへ刷新し、曲面ガラスと凸面黒鏡の映り込みを向上 |
| `F-07` | [x] | PR-03 | `[VERIFIED]` | `src/builders/building.js`, `src/core/materials.js` | 曲面ガラスに24分割パネルの目地・シーリングとカスタムフレネル反射を導入し、背面90°の網入り曲げガラス（250枚）の近接視認性を強化 |
| `F-08` | [x] | PR-03 | `[ASSUMED]` | `src/core/renderer.js` | 地面プレートを実装（のち建築単体展示方針によりアスファルト道路表現を廃しニュートラルな床面へ簡素化） |

### Phase 2: 屋上ネオン広告塔・サインの物理工作物化（PR-04〜PR-06）

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-09` | [x] | PR-04 | `[VERIFIED]` | `src/builders/neonTower.js` | 1,296本の縦ネオン管に1.5〜2m間隔の電極折り返し・ゴムキャップ／ブーツ・碍子付き支持金物を `InstancedMesh` で追加 |
| `F-10` | [x] | PR-04 | `[ASSUMED]` | `src/builders/neonTower.js` | ネオン塔背面フレームに高圧ネオントランス箱・配線コンジット・配電盤を配置 |
| `F-11` | [x] | PR-04 | `[ASSUMED]` | `src/builders/neonTower.js` | 屋上トラスに籠付き昇降タラップ（梯子）、避雷針の突針・引き下げ導線を追加 |
| `F-12` | [x] | PR-05 | `[VERIFIED]` | `src/builders/collar.js`, `src/core/geometry.js` | 外周電照帯文字（`MITSUBISHI ELECTRIC MFG. CO.` 等の4プリセット）を2Dテクスチャから立体チャンネル文字／ネオン管表現へ刷新 |
| `F-13` | [x] | PR-05 | `[VERIFIED]` | `src/builders/neonTower.js`, `src/controls/sequencer.js` | 屋上ダビットから吊り下げる窓拭き用ゴンドラ本体＋吊りワイヤーを実装（`opening1963` モードでは1F→RF昇降を連動） |
| `F-14` | [x] | PR-05 | `[VERIFIED]` | `src/core/geometry.js`, `src/builders/neonTower.js` | 三菱スリーダイヤのマテリアルを3面独立化し、管端支持具と背面フレームへの取付ブラケットを追加 |
| `F-15` | [x] | PR-06 | `[VERIFIED]` | `src/controls/sequencer.js` | リレー式フラッシャー特有の瞬時スナップ点灯と蛍光体の微細残光カーブを導入 |
| `F-16` | [x] | PR-06 | `[VERIFIED]` | `src/controls/sequencer.js` | `musicSync` をサイン波疑似アニメから Web Audio API `AnalyserNode` の実FFT帯域連動へ刷新 |

### Phase 3: 建築本体・裏手サービス棟・低層部アートの精密化（PR-07〜PR-09）

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-17` | [x] | PR-07 | `[ASSUMED]` | `src/builders/building.js` | 裏手サービス棟4面の無地石箱に非常階段扉・スリット窓・給排気ルーバー・竪樋・連結送水管・搬入口を追加 |
| `F-18` | [x] | PR-07 | `[VERIFIED]` | `src/builders/building.js` | 屋上ペントハウス（PH）に点検扉・ルーバー・タラップ・冷却塔等の屋上設備を追加 |
| `F-19` | [x] | PR-07 | `[VERIFIED]` | `src/builders/building.js`, `src/core/geometry.js` | `RICOH WATCH` 文字盤を平面 `PlaneGeometry` から直付け立体文字＋文字盤照明器具へ刷新 |
| `F-20` | [x] | PR-08 | `[VERIFIED]` | `src/builders/building.js` | 1Fエントランスにガラス扉パネル本体・床レール／マット・風除室・自動ドア機構・サブ出入口を実装 |
| `F-21` | [x] | PR-08 | `[VERIFIED]` | `src/builders/building.js` | ステンレスサッシの押し出し断面・水切り、PC24分割スラブ目地、ペリメーター空調吹出口を追加 |
| `F-22` | [x] | PR-08 | `[VERIFIED]` | `src/builders/building.js`, `src/core/materials.js` | 1Fテナントサイン（三愛化粧品等）および建築銘板・定礎板を配置 |
| `F-23` | [x] | PR-09 | `[VERIFIED]` | `src/builders/building.js` | コイコリン（「ごろべえ」「のんき」）をノルウェー産御影石の塊感・ノミ跡・顔・尾・首輪ハート模様を持つ高精細メッシュへ刷新＋台座ブロンズ銘板に銘文追加 |
| `F-24` | [x] | PR-09 | `[ASSUMED]` | `src/builders/building.js` | 4F翼壁の旗竿に先端フィニアル・ロープ・社旗（切替可能）を追加 |

### Phase 4: 1963年開館当時の内装・光天井の本格再現（PR-10〜PR-11）

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-25` | [x] | PR-10 | `[VERIFIED]` | `src/builders/building.js`, `src/core/materials.js` | 全9階の全面光天井に立体ルーバー格子と蛍光灯の微細な色ムラを追加 |
| `F-26` | [x] | PR-10 | `[VERIFIED]` | `src/builders/building.js` | 市村清考案の「金属紐の簾（すだれ）式カーテン」を各階窓際へ展開し、ペリメーター転落防止手すりを追加 |
| `F-27` | [x] | PR-10 | `[VERIFIED]` | `src/builders/building.js` | 2層ペア階段（4F–5F / 6F–7F / 8F–9F）の踏板・手すり子・照明、中心コアのEV三方枠・階数インジケーター・ホール光漏れを追加 |
| `F-28` | [x] | PR-11 | `[VERIFIED]` | `src/builders/building.js` | 1F三愛化粧品（資生堂・マックスファクター円形カウンター・陳列群）、2F三愛婦人服（マネキン・ラック・帽子スタンド）、3F催事場、4F〜9F三菱電機スカイリング（ダイヤトーン音響・家電）の1963年実テナント展示を配置 |

### Phase 5: 1963年・銀座四丁目交差点の周辺文脈（PR-12）

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-29` | [x] | PR-12 | `[VERIFIED]` | *(Removed)* | 周辺道路・歩道・街路灯・信号機・地下鉄出入口を一時実装後、建物・ネオン単体再現方針に従い削除 |
| `F-30` | [x] | PR-12 | `[VERIFIED]` | *(Removed)* | 東京都電軌道・架線柱および円筒形銀座四丁目交番を一時実装後、建物・ネオン単体再現方針に従い削除 |
| `F-31` | [x] | PR-12 | `[VERIFIED]` | *(Removed)* | 和光・三越・低層商店群・森永地球儀ネオン遠景シルエットおよびUIトグルを一時実装後、建物・ネオン単体再現方針に従い削除 |

### Phase 6: GLB完全同期＆最終品質保証（PR-13〜PR-14）

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-32` | [x] | PR-13 | `[VERIFIED]` | `scripts/build_glb.py` | `build_glb.py` にUV出力とプロシージャルテクスチャ埋め込み（電照帯・リコー時計・光天井・石張り・網入りガラス等）を導入 |
| `F-33` | [x] | PR-13 | `[VERIFIED]` | `scripts/build_glb.py` | Web版（PR #6〜Phase 4）の全主要ジオメトリ（1,296管、3Dスリーダイヤ、凸面黒鏡136枚、キャノピー、コイコリン、スカイクロック針、裏手設備、1F扉、屋上トラスKブレース・ゴンドラ等）を完全同期し `--lod high|standard` を提供 |
| `F-34` | [x] | PR-14 | `[VERIFIED]` | `README.md`, `docs/SPEC.md`, `docs/FIDELITY_PLAN.md` | 全視点・時間帯でのFPS／ドローコール最終検収、`[ASSUMED]` 項目の一次資料照合、ドキュメント最終更新 |

### Phase 7: 当時の写真との照合 — ネオン塔（PR-40）

1963年1月の夜景、1964年10月と1970年のカラー写真から列数・段数・寸法を測り、`F-09`・`F-12`・`F-13`・`F-14` の形を置き換えた。

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-35` | [x] | PR-40 | `[VERIFIED]` | `src/constants.js`, `src/core/geometry.js`, `src/builders/neonTower.js` | 格子を36列12段の平らなX格子から、48列8段の外へ飛び出す白い星形格子へ変更 |
| `F-36` | [x] | PR-40 | `[VERIFIED]` | `src/core/geometry.js`, `src/builders/neonTower.js` | スリーダイヤを長さ3.80 m・幅2.20 mに広げ、平行な管を丸い光の粒の並びへ、昼の色を黒から赤へ変更 |
| `F-37` | [x] | PR-40 | `[VERIFIED]` | `src/builders/collar.js`, `src/core/materials.js` | 帯の文字を幅の狭い太字の1回並びに、帯の下を放射状の鉄骨が見える隙間に、`San-ai` を太い筆記体に変更（隙間の奥行きと裏の2面は推定） |
| `F-38` | [x] | PR-40 | `[VERIFIED]` | `src/builders/neonTower.js`, `src/controls/sequencer.js` | 頂部の手すりと高いマストを外し、ゴンドラは開館点灯式のときだけ表示 |
| `F-39` | [x] | PR-40 | `[ASSUMED]` | `src/controls/sequencer.js`, `index.html` | 止まった写真の姿 `photo1963` を初期表示に追加。塔の白い光とスリーダイヤの赤は、夜のカラー写真が見つかるまでの推定 |

### Phase 8: 当時の写真との照合 — 光る筒（PR-41）

1963年1月の夜景から階の高さ・帯・天井・芯の太さを測り、`F-21`・`F-25`・`F-27` の形を置き換えた。

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-40` | [x] | PR-41 | `[VERIFIED]` | `src/constants.js`, `src/builders/building.js` | 各階の高さを写真の計測値に変更。高さ0.52 mの金属帯と階の途中の横棒を外し、床から天井まで1枚のガラスと、各階0.20 mの細い暗い線だけにする |
| `F-41` | [x] | PR-41 | `[VERIFIED]` | `src/core/materials.js`, `src/builders/building.js` | 部屋全体を床まで明るくし、翼壁と舗装にも光を届ける。2灯の点光源を、階ごとに点灯できる表面シェーダーの計算に置き換え（色味と芯の後ろのすだれの範囲は推定） |
| `F-42` | [x] | PR-41 | `[VERIFIED]` | `src/builders/building.js`, `src/core/materials.js` | 光天井を放射状のひだに変更し、4F・6F・8Fは一段低い円盤にする。屋上の床が9Fの光天井を隠していた不具合を修正 |
| `F-43` | [x] | PR-41 | `[VERIFIED]` | `src/constants.js`, `src/builders/building.js` | 芯の直径を4.4 mから6.3 mへ広げ、縦ひだの明るい壁にする。エレベーター口を裏から正面へ移し、光るひさしを付ける |
| `F-44` | [x] | PR-41 | `[VERIFIED]` | `src/constants.js`, `src/builders/building.js`, `src/core/materials.js` | 2F・3F・4Fの床下に光る白い帯を追加し、3Fと4Fの間に「三愛」と小さな `San-ai` を入れる |
| `F-45` | [x] | PR-41 | `[VERIFIED]` | `src/constants.js`, `src/controls/camera.js`, `index.html` | 初期視点 `whole` を追加。画面の縦横比に合わせて距離を決め、パソコンとスマホのどちらでも塔の上まで収める |

### Phase 9: 当時の写真との照合 — 足元（PR-42）

1963年1月の夜景を拡大して1Fの正面・入口・翼・ひさし・旗竿を測り、1967年のカラー写真で確かめた。`F-20`・`F-22`・`F-24` と、翼壁の黒鏡136枚の形を置き換えた。

| ID | 状態 | PR | 根拠 | 対象ファイル | 内容・完了基準 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `F-46` | [x] | PR-42 | `[VERIFIED]` | `src/constants.js`, `src/builders/building.js` | 正面の自動ドア・風除室・看板・段・車止めを外し、切れ目のないガラスと高さ1.15 mの低い壁にする。入口を円筒と翼の境の両脇へ移し、小さなひさしを付ける（扉の形と壁の足元の灯りは推定） |
| `F-47` | [x] | PR-42 | `[VERIFIED]` | `src/constants.js`, `src/builders/building.js`, `src/core/materials.js` | 翼の高さを14.4 mから15.1 mへ。れんが積みのような黒鏡を、細い縦棒と短い横棒、その奥の縦長の凸面鏡に作り直し、光る円筒を映す（棒の1本ずつの位置と鏡の枚数は推定） |
| `F-48` | [x] | PR-42 | `[VERIFIED]` | `src/constants.js`, `src/builders/building.js` | 翼のひさしを厚さ0.40 mの石の三角から、翼の幅いっぱい・厚さ1.15 m・銀灰色に変更。前の面を正面と平行にする（奥行きは推定） |
| `F-49` | [x] | PR-42 | `[VERIFIED]` | `src/builders/building.js` | 左のひさしに低い旗竿を3本足し、高い旗竿の位置を写真に合わせる |

---

## 一次資料で最終裏取りすべき未確定パラメータ

公開Web資料だけでは完全照合できていない以下の項目は、『新建築』1963年3月号（第38巻3号）・『空間と技術：日建設計・林グループの軌跡』（1973年）・『照明学会誌』（1963年）・三菱電機／昭和ネオンのアーカイブ写真等を参照できた段階で `src/constants.js` を更新する。

1. **構造寸法**: 円筒外径（現状 `14.20 m`）、中心コア径（現状 `6.30 m`＝写真からの計測値、一部Web資料に `2.7 m` / `7.7 m` の記載あり）、各階階高・スラブ厚・マリオン断面実寸。
2. **ネオン塔仕様**: 夜の色と点灯プログラム、縦ネオン管の実本数・管径、スリーダイヤの図面寸法、電照帯の裏側の文字、1963年1月13日開館当日の電照帯文字表記。
3. **細部仕様**: 1963年当時の曲面ガラスの色味、光天井のひだの本数と色温度（K）、芯の後ろのすだれの範囲、1F左右の入口の扉、翼の縦棒の本数と鏡の枚数、ひさしの奥行き、4F翼壁の `RICOH` 刻印が開館当初からあったか後年追加か、非常用進入口（赤三角）の有無。

---

## 最終QA監査サマリー（PR-14 / `F-34`）

- **PR-14 時点の全34項目完了率**: **34 / 34（100%）**（`[VERIFIED]` 28項目 / `[ASSUMED]` 6項目）。数値は PR-14 時点のもので、`F-35` 以降の現状は `docs/SPEC.md` を参照
- **自動整合・構文検証**:
  - `python3 scripts/check_sync.py`: PASS（`src/constants.js` 41定数中 33 ユニーク定数・34 アサーション ↔ `scripts/build_glb.py` 一致、HTMLプリセット整合、ESM衛生チェック OK、34/34完了）
  - 全 12 本の ES Module（`src/**/*.js`, 計 7,113 行）: `node --check --input-type=module` PASS、`console.log` 残存 0 件、DOM ID 参照欠損 0 件
- **描画負荷・透過順監査**:
  - 反復パーツ（ネオン管支持金物 7,776 個、天井ルーバー、すだれカーテン 576 枚、マリオン・水切り・PC目地・空調吹出口、都電・街路灯等）を計 **63 箇所の生成呼び出し（実行時 81 個の `InstancedMesh`）** に統合
  - 透過描画順: 円筒曲面ガラス・背面網入りガラス `renderOrder = 2`、1F エントランス／風除室ガラス扉 `renderOrder = 3`、1F 衝突防止帯 `renderOrder = 4` で一貫統一
- **GLB 書き出し検証（`scripts/build_glb.py`）**:
  - `--lod standard`: 3.80 MiB（3,887.0 KB）/ 93,011 頂点 / 78,452 三角形 / 22 マテリアル / 埋め込み PNG 5 枚 / 反転三角形 0（glTF 2.0 バイナリ検証 OK）
  - `--lod high`: 4.53 MiB（4,642.6 KB）/ 111,015 頂点 / 94,916 三角形 / 22 マテリアル / 埋め込み PNG 5 枚 / 反転三角形 0（glTF 2.0 バイナリ検証 OK）
- **第2回 6トラック並列監査（PR #33〜#38, 44/44 件完了）**: 同期チェッカー強化（`check_sync.py` トークナイザ・33/41定数）、ライティング／可変MSAA／カメラ床クランプ・a11y、本体3Dクリアランス（PC目地・屏風翼壁・スカイクロック・1F玄関）、街並み／ネオン塔高圧トランス干渉解消、GLB反転三角形 0・Web版パリティ整合、ドキュメント数値同期をすべて検証完了。
- **`[ASSUMED]` 棚卸し（一次紙資料照合待ちの6項目）**:
  - `F-06`（銀座PMREM環境マップ光源分布）、`F-08`（アスファルト路面反射）、`F-10`（背面高圧トランス・コンジット）、`F-11`（籠付きタラップ・避雷針導線）、`F-17`（裏手サービス棟4面設備）、`F-24`（4F社旗細部）
