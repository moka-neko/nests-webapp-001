# NestJS・Prisma・画面アプリ（このプロジェクトの決めごと）

- 対象：API（NestJS 11、Prisma 7.8、PostgreSQL）と、`apps/admin`（Vite＋React）・`apps/public`（Next.js）
- 技術そのものの事実は、チームのナレッジストア（`agents-dev-team` の `docs/knowledge/`）を見る。ここには、このプロジェクトで決めたことと、つまずいた点だけを書く。
- 根拠：work-log/run-002（06-design.md の「6」）、run-001 の「困ったこと」

## セッションを始めるとき

1. `npm ci`
2. `npx prisma generate`（**先に行う**。しないと unit テストと型の確かめが「@prisma/client にない」で失敗する）

## テスト

| 種類 | 置き場所 | コマンド | 注意 |
| --- | --- | --- | --- |
| unit | `src/**/*.spec.ts` | `npm test` | Prisma と外部サービスはモック。DB は要らない |
| e2e | `test/*.e2e-spec.ts` | `npm run test:e2e` | PostgreSQL が要る（`DATABASE_URL`・`DIRECT_URL`）。`npx prisma migrate deploy` を先に |
| 画面 | なし | `npm run build:admin`、`npm run build:public` と目視 | テストの道具は入れていない |

CI（`.github/workflows/ci.yml`）は、PR と develop・main への push で、`npm test`、ビルド、e2e を回す。

## 型の確かめ

- **jest が通っても、型の誤りは残る。** tsconfig の `isolatedModules: true` のため、ts-jest は型を確かめない（チームの記事 `ts-jest-29.4.md` の K-02・K-03）。型は別に `npx tsc` で確かめる。
- API の本体：`npx tsc -p tsconfig.build.json --noEmit`。ただし **`tsconfig.build.json` は `**/*spec.ts` を除いている**ので、テストの型は見ない。
- テストの型：`npx tsc --noEmit -p tsconfig.json` を使い、出力から `apps/` の行を除いて読む（ルートの tsconfig は `apps/` も含み、画面側の誤りが大量に出るため）。2026-12-09 時点で、既存の誤りが `auth.service.spec.ts`・`dev-seed.service.spec.ts` にある。
- 画面：`npm run build:admin`（中で `tsc -b`）、`npm run build:public`。
- この環境の版は ts-jest 29.4.11、TypeScript 5.9.3。記事の確かめた版（ts-jest 29.4.15、TypeScript 6.0.3）と違うが、型の誤りのあるテストが jest では通り、tsc では TS2322 になることを、この版で確かめた（2026-12-09、run-002）。

## DB とマイグレーション

- 検証環境の DB は、作り直してよい（人間の回答 Q-011、run-002）。本番はまだない。
- マイグレーションの名前は日付（`prisma/migrations/YYYYMMDDHHMMSS_…`）。別のブランチで足したものを統合すると、適用済みより古い名前が後から入ることがある。`migrate deploy` はそのまま適用する（チームの記事 `prisma-7.8-migrate-order.md`、確かさは「未確認」）。互いに依存する変更は試していないので、古い名前を後から足すときは確かめる。

## コードを触るとき

- `npm run lint` は `eslint --fix` で、コミット済みのファイルを書き換える。確かめるだけなら `npx eslint <ファイル>`（`--fix` なし）。
- 改行コードは CRLF と LF が混ざっていて、`.gitattributes` はない（run-002 D-5 で入れないと決めた）。**触るファイルの今の改行コードを保つ**（エディタで全体を変換しない）。
