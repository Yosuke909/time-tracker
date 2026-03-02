# ⏱ Time Tracker - 52週間の時間管理

個人用の時間追跡Webアプリ。ブラウザのlocalStorageでデータを永続化します。

## 🚀 デプロイ手順（Vercel）

### 1. GitHubにリポジトリを作成

```bash
cd time-tracker
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/time-tracker.git
git push -u origin main
```

### 2. Vercelでデプロイ

1. [vercel.com](https://vercel.com) にGitHubアカウントでログイン
2. 「Add New Project」をクリック
3. 先ほどのリポジトリを選択
4. Framework Preset: **Vite** を選択
5. 「Deploy」をクリック

→ 数分で `https://time-tracker-xxxxx.vercel.app` のURLが発行されます！

### 3. 以降の更新

```bash
git add .
git commit -m "update"
git push
```
pushするだけでVercelが自動で再デプロイします。

## 📱 機能

- **52週間対応**: Week 1〜52 を切り替えて時間を記録
- **カテゴリ管理**: 追加・削除・カラー設定が自由
- **分析ダッシュボード**: 任意の週範囲でカテゴリ別時間を可視化
- **データ永続化**: localStorage でブラウザにデータ保存（タブを閉じてもOK）
- **バックアップ**: JSONエクスポート/インポート対応
- **CSV出力**: スプレッドシートで分析するためのCSVエクスポート

## ⚠️ 注意点

- データはブラウザのlocalStorageに保存されるため、**同じブラウザ・同じ端末**でのみアクセス可能
- ブラウザのデータを消去するとデータも消えるため、定期的にJSONバックアップを推奨
- 別端末に移行する場合はJSONエクスポート→インポートで対応

## 🛠 ローカル開発

```bash
npm install
npm run dev
```

http://localhost:5173 で起動します。
