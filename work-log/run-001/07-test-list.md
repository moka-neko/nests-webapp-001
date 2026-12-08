# テスト一覧

## テスト

| テスト名（〇〇の場合、××になる） | 層 | 仕様ID | ファイル |
| --- | --- | --- | --- |
| MAIL_FROMが未設定でMAIL_USERが noreply@example.com の場合、差出人は「友達先生日本語会話教室応募管理 <MAIL_USER>」になる | 計算の単体テスト（nodemailer だけモック。差出人の組み立てを結果で確認） | SPEC-003 | src/mail/mail.service.from.spec.ts |
| MAIL_FROMが未設定でMAIL_USERが apply-admin@tomodachi.example.jp の場合、同上（MAIL_USER の値が `<>` の中に入ることの確認） | 同上 | SPEC-003 | src/mail/mail.service.from.spec.ts |
| MAIL_FROMが設定されている場合、既定ではなくMAIL_FROMの値が差出人になる（実装前から通る。退行を防ぐ確認） | 同上 | SPEC-003、決定事項 5（MAIL_FROM を設定している環境がある） | src/mail/mail.service.from.spec.ts |

- 既存の `src/mail/mail.service.spec.ts` は変えていない。新しいファイルを足した（`tests/` に当たる場所で既存の行は変えていない）。
- テスト用の補助のファイルは足していない。

## テスト対象外（テストを書かないもの）

| 仕様ID | 理由 | 確認方法 |
| --- | --- | --- |
| SPEC-001（管理画面の見出し `apps/admin/src/components/Layout.tsx`） | 開発リポジトリの apps/admin にフロントのテスト環境（テストの道具・設定・既存のテスト）がない。見出しの文字1か所のために新設するのは作りすぎ。 | 1) `grep -rn "塾" apps/admin/src` が0件。2) `grep -rn "友達先生日本語会話教室の応募管理" apps/admin/src/components/Layout.tsx` が1件。3) `npm run build:admin` が成功する（現状でも成功を確認済み） |
| SPEC-002（公開サイトの見出し `apps/public/app/page.tsx` とタブの題名 `apps/public/app/layout.tsx`） | 同上（apps/public にもテスト環境がない） | 1) `grep -rn "塾" apps/public/app` が0件。2) `grep -rn "友達先生日本語会話教室 応募フォーム" apps/public/app/page.tsx apps/public/app/layout.tsx` が2件（見出しと題名）。3) `npm run build:public` が成功する（現状でも成功を確認済み） |

- 現状（実装前）の grep：`apps/admin/src/components/Layout.tsx:26` の「塾 応募管理」、`apps/public/app/page.tsx:7` の「塾 応募フォーム」、`apps/public/app/layout.tsx:5` の「塾 応募フォーム」が残っている。実装後の確認は上の条件で reviewer / runner が行える。
- SPEC-004（`.env.example` と docs）・SPEC-005（変えない箇所）もテストを書かない。文字の置き換えだけで、grep で確認する（SPEC-005 は `src/admin/totp.service.ts`、`src/main.ts`、`api-design-document.json` の「塾」が残っていること）。

## 実装前に失敗することの確認

- 準備：開発リポジトリで `npm ci`、`npx prisma generate`（Prisma クライアントが生成されておらず、DB を使う11本のテストが読み込みに失敗していたため。実装とは無関係）
- 実行したコマンド：`npx jest`（開発リポジトリのフォルダで）。実装前の状態。
- 結果：追加したファイルの 3 件中 2 件が失敗した（受け取った値は「塾応募管理 <noreply@example.com>」など。期待は「友達先生日本語会話教室応募管理 <…>」）。全体は 20 本中 19 本が通り、116 件中 2 件が失敗（追加したテストの 2 件だけ）。
- 最初から通ったテスト：「MAIL_FROMが設定されている場合…」の 1 件。理由：MAIL_FROM が設定されているときの動きは今も変わらない。実装で既定の文字列だけを変えたときに MAIL_FROM の優先を壊していないことを守るための確認で、失敗を見るためのテストではない。
- 記録したコミット：`2562140`（`python3 scripts/check-tests-unchanged.py` は、最初のコミットのあとに既存のテストを変えていないことを実装後に確かめるために使う。このコミットが基準）

## 期待値を決められなかったケース

なし

## 推測した点

- 差出人の形は、窓口の指示の「友達先生日本語会話教室応募管理 <${MAIL_USER}>」を期待値にした（05-spec.md の SPEC-003 は `<…>` と省略されているため）。名前と `<` の間は半角スペース1つ（現行の「塾応募管理 <…>」と同じ形）。
