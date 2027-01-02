# San-ai Dream Center & Mitsubishi Electric Neon Tower (1963) — 3D Reconstruction

1963年（昭和38年）1月13日に銀座四丁目交差点に誕生した**三愛ドリームセンター**（設計：林昌二／日建設計）および屋上の**三菱電機「電子頭脳」ネオン塔**を、実寸スケール（`1 unit = 1 m`・軒高 31.0 m・ネオン塔頂 48.0 m・アンテナ頂 50.6 m）で再現したインタラクティブ 3D Web ビューアー＆ glTF 2.0 (`.glb`) ジェネレーターです。

- **ライブデモ（GitHub Pages）**: https://teduryu.github.io/san-ai-dream-center-neon/
- **Fidelity Plan 進捗**: **34 / 34 完了**（Phase 0〜6 全項目実装済み・詳細は [`docs/FIDELITY_PLAN.md`](docs/FIDELITY_PLAN.md)）

## 主な特徴

- **光学・レンダリング基盤（Three.js r170 ES Modules）**
  - `HalfFloatType` MSAA レンダーターゲット + `EffectComposer` + 選択的 `UnrealBloomPass` + `OutputPass`（`ACESFilmicToneMapping`）により、近接・逆光角でも白飛びしないネオンハレーションを実現
  - 銀座四丁目の夜間光源分布を反映した `1024×512` PMREM 環境マップ、24分割曲面ガラスのカスタムフレネル反射＆目地、背面90°の網入り曲げガラス（新光硝子工業製250枚）を再現
- **48列×8段 星形立体格子ネオン塔 ＆ 3面スリーダイヤ（1963年1月の写真から計測）**
  - 枠ごとに外へ飛び出す白い星形格子、その奥で光る面と縦のネオン管（1枠3本・計1,152本は推定）、支持金物、高圧ネオントランス48基・配線コンジット・配電盤、籠付きタラップ、避雷針＆引き下げ導線を装備
  - 外周電照帯（4プリセット）の立体チャンネル文字化、開館点灯式（`opening1963`）だけに現れる窓拭き用ゴンドラ、丸い光の粒を蜂の巣状に並べた赤いスリーダイヤ3面、帯の下の暗い隙間と放射状の鉄骨、太い筆記体の `San-ai`
  - リレー式フラッシャーの瞬時スナップ点灯・蛍光体残光カーブ・50Hzリップル、および Web Audio API `AnalyserNode` による実 FFT 帯域連動（`musicSync`）を実装
- **建築本体・1963年開館当時の内装・低層アート**
  - 床から天井まで1枚の曲面ガラス、放射状のひだの全面光天井（4F・6F・8Fは一段低い円盤）、3本の光る白い帯（3F–4F間に「三愛」）、床まで明るい部屋、市村清考案の金属紐すだれ式カーテン、ペリメーター転落防止手すり、2層ペア階段（4F–5F / 6F–7F / 8F–9F）、直径6.3 mの縦ひだの芯と正面のエレベーター口
  - 1F 三愛化粧品（資生堂・マックスファクター円形カウンター）、2F 三愛婦人服、3F 催事場、4F〜9F 三菱電機スカイリング（ダイヤトーン音響・家電・展望ギャラリー）の1963年実テナントを配置
  - 1963年1月の写真に合わせた1F正面（扉のない低い壁と切れ目のないガラス、左右の翼のきわの入口）、光る円筒が映る縦長の凸面鏡とブロンズの縦棒の翼、銀色のひさし、ノルウェー産御影石「コイコリン（ごろべえ／のんき）」彫刻（ノミ跡バンプ・首輪ハート模様・ブロンズ銘板）、旗竿5本＆風揺れ社旗（UI切替可）、裏手サービス棟4面設備＆屋上ペントハウス（冷却塔・点検扉）、立体文字 `RICOH WATCH` 大時計＆専用照明
- **年代・広告・点灯モードのリアルタイム切替**
  - **帯広告切替**: `MITSUBISHI ELECTRIC MFG CO`（1963開館期）／`みつびしでんき`／`三菱電機`／`三菱カラーテレビ ネオカラー`
  - **ガラス面懸垂幕切替**: なし（1963開館時）／`三菱電機ショールーム`／`三菱カラーテレビ カラット6 (TOKYO 1964)`／`未来を開発する 三菱電機`
  - **ネオン演出**: 1963 写真の姿（初期表示・夜の色は推定）／オートプログラム／1963.1.13 開館点灯式シーケンス／全面深紅／赤・青ツートン／多色ネオカラー・ウェーブ／音楽連動リズム
  - **時間帯プリセット**: 夜景・夕景（トワイライト）・昼景
- **UV・プロシージャルPNGテクスチャ埋め込み glTF 2.0 (`.glb`) 書き出し**
  - `scripts/build_glb.py` により、6種のプロシージャル PNG テクスチャと全プリミティブ `TEXCOORD_0` を埋め込んだ単体バイナリ `.glb`（`--lod standard` / `--lod high`）を生成可能

## ローカルでの起動

```bash
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く
```

## glTF 2.0 (`.glb`) の生成と整合チェック

```bash
# 標準LOD（約 4.70 MiB / 118,797 頂点 / 87,001 三角形 / 埋め込み PNG 6 枚）
python3 scripts/build_glb.py --out dist/san_ai_dream_center_1963.glb --lod standard

# 高精細LOD（約 5.19 MiB / 130,949 頂点 / 97,401 三角形 / 1,152本縦ネオン管を含む）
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
│   │   ├── collar.js       # 帯の下の隙間と鉄骨・San-ai 筆記体 ＆ 3Dチャンネル電照広告帯
│   │   └── neonTower.js    # 48×8 星形立体格子ネオン塔・支持金物・トランス・ゴンドラ・3面スリーダイヤ
│   └── controls/
│       ├── camera.js       # オービット/パン/ズーム ＆ 銀座視点プリセット
│       └── sequencer.js    # リレー残光シーケンサー ＆ Web Audio FFT（AnalyserNode）音楽連動
└── scripts/
    ├── build_glb.py        # UV・PNGテクスチャ埋め込み glTF 2.0 (.glb) 出力（--lod standard|high）
    └── check_sync.py       # 定数・プリセット・GLB・ESM・Fidelity台帳の自動整合チェック
```

## ライセンス

MIT License
