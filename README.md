# San-ai Dream Center & Mitsubishi Electric Neon Tower (1963) — 3D Reconstruction

1963年（昭和38年）1月13日に銀座四丁目交差点に誕生した**三愛ドリームセンター**（設計：林昌二／日建設計）および屋上の**三菱電機「電子頭脳」ネオン塔**を、実寸スケール（`1 unit = 1 m`・全高 48.0 m）で再現したインタラクティブ 3D Web ビューアー＆ glTF 2.0 (`.glb`) ジェネレーターです。

## 主な特徴

- **実寸スケールの建築再現（全高 48.0 m）**
  - 地上9階・軒高 31.0 m の総ガラス張り円筒建築（外径 14.2 m、24分割曲面カーテンウォール＆ステンレスマリオン、センターコア構造）
  - 竣工当時の象徴であった各階 **2,000ルクス光天井**、センターコア、展示台・間仕切りの内装シルエット
  - 3F–4F間の無文字盤リング時計 **スカイクロック（リコー時計）**、低層基壇（流政之モチーフ側壁＆コイコリン像台座）、背面の **RICOH WATCH 時計棟**
- **36列×12段 立体格子ネオン塔 ＆ 3面スリーダイヤ**
  - 昼間は白塗装アルミのX字立体格子と暗色パンチングメタルのスリーダイヤ、夜間は HalfFloat HDR `EffectComposer` + 選択的 `UnrealBloomPass` + `OutputPass`（`ACESFilmicToneMapping`）による白飛びしない3Dネオン管発光とハレーションを再現
- **年代・広告・点灯モードのリアルタイム切替**
  - **帯広告切替**: `MITSUBISHI ELECTRIC MFG. CO.`（1963開館期）／`みつびしでんき`／`三菱電機`／`三菱カラーテレビ ネオカラー`
  - **ガラス面懸垂幕切替**: なし（1963開館時）／`三菱電機ショールーム`／`三菱カラーテレビ カラット6 (TOKYO 1964)`／`未来を開発する 三菱電機`
  - **電子頭脳ネオン演出**: オートプログラム／1963.1.13 開館点灯式シーケンス／全面深紅／赤・青ツートン／多色ネオカラー・ウェーブ／音楽連動リズム
  - **時間帯プリセット**: 夜景・夕景（トワイライト）・昼景
- **ゼロビルド ES Modules ＆ glTF 2.0 (`.glb`) 書き出し**
  - ブラウザだけでそのまま動作するネイティブ ES Modules (`importmap`) + Three.js r170 構成
  - `scripts/build_glb.py` により単体バイナリ `.glb`（`1 unit = 1 m`）を生成可能

## ローカルでの起動

```bash
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く
```

## glTF 2.0 (`.glb`) の生成

```bash
python3 scripts/build_glb.py --out dist/san_ai_dream_center_1963.glb
```

## ディレクトリ構成

```
├── index.html              # HUD・コントロールパネル・Three.js エントリー
├── docs/
│   ├── SPEC.md             # 史料に基づく寸法・構造・点灯仕様書
│   └── FIDELITY_PLAN.md    # 実物細部再現のマスター台帳（F-01〜F-34）・検収基準
├── src/
│   ├── constants.js        # 実寸定数（1 unit = 1 m）・プリセット定義
│   ├── main.js             # アプリ初期化・アニメーションループ・UI制御
│   ├── core/
│   │   ├── renderer.js     # WebGL2 + HalfFloat HDR Bloom + ACESFilmic + 昼/夕/夜ライティング
│   │   ├── materials.js    # PBR材質・電照帯/懸垂幕/時計 CanvasTexture 生成
│   │   └── geometry.js     # 曲面パネル・菱形ジオメトリヘルパー
│   ├── builders/
│   │   ├── building.js     # 9階ガラス円筒・光天井・内装・スカイクロック・背面時計棟
│   │   ├── banners.js      # ガラス面懸垂幕（年代別切替）
│   │   ├── collar.js       # San-ai 赤ネオン帯 ＆ 電照広告帯
│   │   └── neonTower.js    # 36×12 立体X格子ネオン塔 ＆ 3面スリーダイヤ
│   └── controls/
│       ├── camera.js       # オービット/パン/ズーム ＆ 銀座視点プリセット
│       └── sequencer.js    # 「電子頭脳」ネオン点灯シーケンサー＆Web Audio連動
└── scripts/
    ├── build_glb.py        # スタンドアロン glTF 2.0 (.glb) 出力スクリプト
    └── check_sync.py       # 定数・プリセット・Fidelity台帳の整合チェック
```

## ライセンス

MIT License
