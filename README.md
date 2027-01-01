# San-ai Dream Center & Mitsubishi Electric Neon Tower (1963) — 3D Reconstruction

1963年（昭和38年）1月13日に銀座四丁目交差点に誕生した**三愛ドリームセンター**（設計：林昌二／日建設計）および屋上の**三菱電機「電子頭脳」ネオン塔**を、実寸スケール（`1 unit = 1 m`・軒高 31.0 m・ネオン塔頂 48.0 m・アンテナ頂 50.6 m）で再現したインタラクティブ 3D Web ビューアー＆ glTF 2.0 (`.glb`) ジェネレーターです。

- **ライブデモ（GitHub Pages）**: https://teduryu.github.io/san-ai-dream-center-neon/
- **Fidelity Plan 進捗**: **34 / 34 完了**（Phase 0〜6 全項目実装済み・詳細は [`docs/FIDELITY_PLAN.md`](docs/FIDELITY_PLAN.md)）

## 主な特徴

- **光学・レンダリング基盤（Three.js r170 ES Modules）**
  - `HalfFloatType` MSAA レンダーターゲット + `EffectComposer` + 選択的 `UnrealBloomPass` + `OutputPass`（`ACESFilmicToneMapping`）により、近接・逆光角でも白飛びしないネオンハレーションを実現
  - 銀座四丁目（和光・森永地球儀・街灯・路面光）の光源分布を反映した `1024×512` PMREM 環境マップ、24分割曲面ガラスのカスタムフレネル反射＆目地、背面90°の網入り曲げガラス（新光硝子工業製250枚）、プロシージャル舗装の夜間照り返しを再現
- **36列×12段 立体格子ネオン塔 ＆ 3面スリーダイヤ**
  - 1,296本の縦ネオン管＋7,776個の `InstancedMesh` 支持金物（ゴムブーツ・碍子・Yクリップ）、背面フレームの高圧ネオントランス72基・配線コンジット・配電盤、籠付きタラップ、避雷針＆引き下げ導線を装備
  - 外周電照帯（4プリセット）の立体チャンネル文字化、屋上ダビットから吊り下げる窓拭き用ゴンドラ（`opening1963` 連動）、3面独立マテリアルのスリーダイヤ（管端ブーツ＆背面ブラケット付き）
  - リレー式フラッシャーの瞬時スナップ点灯・蛍光体残光カーブ・50Hzリップル、および Web Audio API `AnalyserNode` による実 FFT 帯域連動（`musicSync`）を実装
- **建築本体・1963年開館当時の内装・低層アート**
  - 全9階の全面光天井（立体ルーバー格子＋蛍光灯色ムラ）、市村清考案の金属紐すだれ式カーテン、ペリメーター転落防止手すり、2層ペア階段（4F–5F / 6F–7F / 8F–9F）、中心コアのEV三方枠＆階数インジケーター
  - 1F 三愛化粧品（資生堂・マックスファクター円形カウンター＆風除室・自動ドア・建築銘板）、2F 三愛婦人服、3F 催事場、4F〜9F 三菱電機スカイリング（ダイヤトーン音響・家電・展望ギャラリー）の1963年実テナントを配置
  - 流政之モチーフの凸面黒鏡136枚＆ノルウェー産御影石「コイコリン（ごろべえ／のんき）」彫刻（ノミ跡バンプ・首輪ハート模様・ブロンズ銘板）、4F翼壁の旗竿＆風揺れ社旗（UI切替可）、裏手サービス棟4面設備＆屋上ペントハウス（冷却塔・点検扉）、立体文字 `RICOH WATCH` 大時計＆専用照明
- **1963年・銀座四丁目交差点の周辺文脈**
  - 中央通り（幅員約27m）・晴海通り（幅員約18m）の舗装・横断歩道・歩道・街路灯・信号機・地下鉄銀座駅A2出入口、東京都電の複線軌道・架線柱、三愛寄贈の円筒形銀座四丁目交番を配置
  - UIトグル（`1963周辺遠景`）で和光・三越・1963年低層2階建て商店群・森永地球儀ネオン（直径12m）の遠景コンテキストを切替可能
- **年代・広告・点灯モードのリアルタイム切替**
  - **帯広告切替**: `MITSUBISHI ELECTRIC MFG. CO.`（1963開館期）／`みつびしでんき`／`三菱電機`／`三菱カラーテレビ ネオカラー`
  - **ガラス面懸垂幕切替**: なし（1963開館時）／`三菱電機ショールーム`／`三菱カラーテレビ カラット6 (TOKYO 1964)`／`未来を開発する 三菱電機`
  - **電子頭脳ネオン演出**: オートプログラム／1963.1.13 開館点灯式シーケンス／全面深紅／赤・青ツートン／多色ネオカラー・ウェーブ／音楽連動リズム
  - **時間帯プリセット**: 夜景・夕景（トワイライト）・昼景
- **UV・プロシージャルPNGテクスチャ埋め込み glTF 2.0 (`.glb`) 書き出し**
  - `scripts/build_glb.py` により、5種のプロシージャル PNG テクスチャと全プリミティブ `TEXCOORD_0` を埋め込んだ単体バイナリ `.glb`（`--lod standard` / `--lod high`）を生成可能

## ローカルでの起動

```bash
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く
```

## glTF 2.0 (`.glb`) の生成と整合チェック

```bash
# 標準LOD（約 3.78 MiB / 92,540 頂点 / 埋め込み PNG 5 枚）
python3 scripts/build_glb.py --out dist/san_ai_dream_center_1963.glb --lod standard

# 高精細LOD（約 4.51 MiB / 110,544 頂点 / 1,296本縦ネオン管・72本襟フルート・136枚凸面黒鏡を含む）
python3 scripts/build_glb.py --out dist/san_ai_dream_center_1963_high.glb --lod high

# 定数・プリセット・GLB寸法・ESM衛生・Fidelity台帳の自動整合チェック
python3 scripts/check_sync.py
```

## ディレクトリ構成

```
├── index.html              # HUD・コントロールパネル・Three.js r170 importmap エントリー
├── docs/
│   ├── SPEC.md             # 史料に基づく寸法・構造・内装・周辺・点灯仕様書
│   └── FIDELITY_PLAN.md    # 実物細部再現のマスター台帳（F-01〜F-34）・QA監査記録
├── src/
│   ├── constants.js        # 実寸定数（1 unit = 1 m）・プリセット定義
│   ├── main.js             # アプリ初期化・アニメーションループ・UI制御
│   ├── core/
│   │   ├── renderer.js     # WebGL2 + HalfFloat HDR Bloom + PMREM IBL + 昼/夕/夜ライティング
│   │   ├── materials.js    # PBR材質・Fresnelガラス・電照帯/懸垂幕/時計/御影石テクスチャ生成
│   │   └── geometry.js     # 曲面パネル・3Dチャンネル文字・スリーダイヤ・RICOH立体文字ヘルパー
│   ├── builders/
│   │   ├── building.js     # 9階ガラス円筒・光天井・1963内装・スカイクロック・コイコリン・背面時計棟
│   │   ├── banners.js      # ガラス面懸垂幕（年代別切替）
│   │   ├── collar.js       # San-ai 赤ネオン帯 ＆ 3Dチャンネル電照広告帯
│   │   ├── neonTower.js    # 36×12 立体X格子ネオン塔・支持金物・トランス・ゴンドラ・3面スリーダイヤ
│   │   └── streetscape.js  # 1963年銀座四丁目交差点・都電軌道・円筒交番・周辺遠景シルエット
│   └── controls/
│       ├── camera.js       # オービット/パン/ズーム ＆ 銀座視点プリセット
│       └── sequencer.js    # リレー残光シーケンサー ＆ Web Audio FFT（AnalyserNode）音楽連動
└── scripts/
    ├── build_glb.py        # UV・PNGテクスチャ埋め込み glTF 2.0 (.glb) 出力（--lod standard|high）
    └── check_sync.py       # 定数・プリセット・GLB・ESM・Fidelity台帳の自動整合チェック
```

## ライセンス

MIT License
