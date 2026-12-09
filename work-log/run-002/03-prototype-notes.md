# プロトタイプのメモ（run-002：develop に claude/serene-hopper-w8cv8g を試しにマージ）

このプロトタイプは確認用で、あとで捨てる。一番大事なのは「推測で決めた点」の一覧。
人間の回答（`00-assignment.md`）：「claude/serene-hopper-w8cv8g 優先。マージした後で run-001 の表示名の変更が必要なら反映、必要なければ無しでよい」。
解き方の基本は「同じ行をぶつかって触ったところは serene-hopper を残す。develop にしかない機能は残す」。

## 作ったもの

- 試しのマージの場所（git worktree）：`/tmp/claude-0/s/633519603790/scratchpad/proto-merge`
- ブランチ：`proto/run-002-merge`（`origin/develop` e2ebd1e から作成。`git merge --no-ff origin/claude/serene-hopper-w8cv8g` の結果をコミット a78ba81、親は e2ebd1e と 811b319）
- **push していない**。`/home/user/nests-webapp-001` の作業ツリーは触っていない（worktree は別の場所）。
- 動かし方：worktree で `npm ci`、`npx prisma generate`、`npx jest`、`npm run build:admin`、`npm run build:public`、`npx nest build`。DB のある確認は、リポジトリに入っている PGlite（`npx pglite-server -p <port>`）に `DIRECT_URL` を向けて `npx prisma migrate deploy`。

### 画面・API（マージ後に両側が揃っているもの）

| 種類 | 内容 | どちら由来 |
| --- | --- | --- |
| API | `POST /teachers/applications/…`（履歴書 `resume` と `interviewCandidateDates` の両方を受ける） | 両方 |
| API | `GET /teachers/applications/interview-candidate-dates`、`GET …/weekly-interviews` | serene |
| API | `POST /teachers/applications/:id/meeting`（Google Meet 発行、または URL を手入力して登録） | serene |
| API | `PATCH /teachers/applications/:id/meeting-url`（Meet URL の手入力登録 #19） | develop |
| API | `POST /jobs/weekly-interview-reminder`（月曜リマインド、`x-cron-secret`） | serene |
| 管理画面 | `/interviews`（面接日程調整）、応募者の編集画面の「面接日程」欄 | serene |
| 管理画面 | 応募者の詳細画面に「Google Meet URL の登録」（develop）と「面接URLの発行と通知」（serene）の2つの欄 | 両方 |
| 公開サイト | 先生応募フォームに、履歴書の入力欄（develop）と面接候補日の選択（serene）の両方 | 両方 |
| 公開サイト | 生徒応募フォームに受講希望回数（serene）、完了画面にメールアドレス（develop）と受講希望回数（serene） | 両方 |

## ぶつかったファイルと解き方

`git merge` の標準の動きでは26ファイルがぶつかった。行末（CRLF／LF）の違いだけでぶつかったものが7つあり、`-Xignore-space-at-eol` を付けると19に減る。7つ（App.tsx、admin の types.ts、MfaPage.tsx、public の types.ts、create-student.dto.ts、teacher-application-response.dto.ts、teachers.service.spec.ts）は両側の変更を取り込むだけで、内容の食い違いはなかった。以下は19ファイル（+上の7）。

| # | ファイル | ぶつかった中身 | 解き方 |
| --- | --- | --- | --- |
| 1 | `prisma/schema.prisma` | develop は `TeacherResume` 表と `resumeUrl` の任意化、serene は `meetingEventId`・`interviewCandidateDates`・`interviewScheduledAt`・`WeeklyInterviewReminder` 表・`desiredLessonsPerWeek` | 両方の列・表をすべて残した（列の重複なし）。`meetingUrl` のコメントは両方の書き方を合わせた |
| 2 | `src/teachers/teachers.service.ts` | develop は履歴書（`toResponse`、`updateMeetingUrl`、`runNotifications`）、serene は候補日・`issueMeeting`・`findWeeklyInterviews`・`notifyMeeting` | 両方を残した。`create`・`update` は両側の項目を合わせて保存。`issueMeeting` の戻り値は `toResponse`（履歴書を含む形）に揃えた（P-11） |
| 3 | `src/teachers/teachers.controller.ts` | develop は写真アップロードと `meeting-url`、serene は `interview-candidate-dates`・`weekly-interviews`・`meeting` | 両方の import とエンドポイントを残した。`:id` より前に固定の道筋が並ぶことを確かめた（起動して道筋の一覧を確認） |
| 4 | `src/teachers/dto/teacher-application-response.dto.ts`（行末のみ） | 履歴書の項目と、面接日程の項目 | 両方残した |
| 5 | `src/teachers/teachers.service.spec.ts`（行末のみ） | develop のテスト（履歴書・Meet URL）と serene のテスト（候補日・`issueMeeting`） | 両方のテストをそのまま残した（書き換えなし）。`issueMeeting` のテストが `update` の引数を固定していたため、サービス側を合わせた（P-11） |
| 6 | `src/teachers/weekly-interviews.ts`（ぶつかりなし、型エラーで直した） | serene の一覧が履歴書なしの型 | 履歴書を取得して返すように直した（P-10） |
| 7 | `src/mail/mail.service.ts` | import の並び、差出人の既定の教室名 | import は両方。教室名は serene（P-04） |
| 8 | `src/notification/notification-templates.ts` | 件名の定義、新規先生応募の運営通知の文 | 件名は両方。運営通知は develop の「履歴書: フォーム入力（管理画面で確認）」と serene の「面接候補日」行の両方（P-09） |
| 9 | `src/students/students.service.ts` | ログ文言が 'notifications'（develop）と 'notification'（serene） | develop（運営 LINE と生徒メールの両方を送るため複数形）。serene の `desiredLessonsPerWeek` の受け渡しは自動で入った |
| 10 | `src/students/dto/create-student.dto.ts`（行末のみ） | develop なし、serene は受講希望回数（必須、1〜7） | serene のまま（P-07） |
| 11 | `src/app.module.ts` | develop は `DevSeedModule`、serene は `GoogleModule`・`JobsModule` | 両方 |
| 12 | `apps/admin/src/App.tsx`（行末のみ） | `/interviews` の追加 | 両方 |
| 13 | `apps/admin/src/components/Layout.tsx` | 見出しの教室名、serene は「面接日程調整」のリンク | 教室名は serene（P-04）。リンクも残した |
| 14 | `apps/admin/src/lib/api.ts` | 401 のとき、develop は戻らない、serene はログイン後に元のページへ戻すため保存 | serene（develop の「ログイン・MFA の 401 を握りつぶさない」直しは同じ関数に残っている） |
| 15 | `apps/admin/src/lib/types.ts`、`apps/public/lib/types.ts`（行末のみ） | 型の追加 | 両方 |
| 16 | `apps/admin/src/pages/MfaPage.tsx`（行末のみ） | develop の MFA の直しと serene のログイン後の遷移先 | 両方 |
| 17 | `apps/admin/src/pages/TeacherDetailPage.tsx` | Meet URL の登録欄が2つ（develop は手入力して登録、serene は発行して通知＋手入力） | **両方残した**（状態・mutation・欄・確認ダイアログとも別名なのでそのまま並べた）（P-01） |
| 18 | `apps/admin/src/pages/TeacherEditPage.tsx` | 送る本文（develop は `...form`＋`resumeUrl` を空なら送らない、serene は項目を並べて送る） | develop の形（`...form`、履歴書 URL は任意）。serene の候補日・確定日時の送信は後ろに書いてあるのでそのまま効く |
| 19 | `apps/public/app/apply/teacher/page.tsx` | develop は履歴書フォーム（学歴・職歴・写真など）、serene は面接候補日の選択 | develop のファイルを土台にして、serene の候補日の読み込み・選択欄・送信項目を足した（P-08） |
| 20 | `apps/public/app/apply/teacher/complete/page.tsx` | develop は LINE ボタン、serene は候補日の表示 | 両方（import も合わせた） |
| 21 | `apps/public/app/apply/student/complete/page.tsx` | develop はメールアドレス、serene は受講希望回数 | 両方（メール→回数の順） |
| 22 | `apps/public/app/layout.tsx`、`apps/public/app/page.tsx` | 教室名の表記 | serene（P-04） |
| 23 | `.env.example` | `MAIL_FROM` の教室名 | serene（P-04）。両側が足した環境変数は両方入っている |
| 24 | `AGENTS.md` | 「Running」の節（develop は起動・Docker・ECR、serene は Swagger とログインの手順） | 両方の節を並べた |
| 25 | `docs/deployment-aws-supabase.md` | `MAIL_FROM` の例（develop は `PUBLIC_SITE_URL` 付き）、develop の ECR 手順と serene の月曜リマインド手順 | `MAIL_FROM` は serene の教室名＋develop の `PUBLIC_SITE_URL`。手順は両方の節 |

自動で入った（ぶつからなかった）serene の追加：`src/google/`、`src/jobs/`、`src/common/guards/cron-secret.guard.ts`、`infra/dev/`、`.github/workflows/deploy.yml` の `deploy-scheduler`、`docs/google-meet-setup.md`、管理画面 `InterviewsPage`・一覧の候補日列・生徒の受講希望回数列。
自動で入った develop の追加：#13・#15〜#31 のうち確かめたもの（下の表）。

### develop にしかない機能が残っているか

| 機能 | 確かめ方 | 結果 |
| --- | --- | --- |
| Meet URL の手入力登録（#19） | 起動して `PATCH /…/:id/meeting-url` を呼ぶ、画面の欄が残っている | 残っている（API は動いた）。画面は2つの欄が並ぶ（P-01） |
| LINE 導線（line-link、メールのリンク） | `build:public` の道筋に `/line-link` 3画面、`/auth/line/add-friend`、メールの `buildTeacherLineLinkUrl` | 残っている |
| 生徒の確認メール（#26） | `students.service.ts` の `sendStudentApplicationConfirmation`、テスト | 残っている |
| 管理者の追加・変更（#27〜#30） | 起動して `/admin/users` の GET・POST、管理画面の `App.tsx` の道筋 | 残っている |
| 履歴書フォームと写真アップロード | 起動して履歴書付きの応募を受け付け、返り値に `resume` が入る | 残っている |
| 開発用のテストデータ（dev-seed） | 起動時に先生5件・生徒5件を登録した | 残っている |

## 動くかの確認

| 項目 | 結果 |
| --- | --- |
| `npm ci` | 成功 |
| `npx prisma generate` | 成功（Prisma 7.8.0） |
| `npx tsc --noEmit -p tsconfig.json` | 失敗：`apps/` の JSX・拡張子のエラーが大量（ルートの tsconfig が `apps/` を含むため。tsconfig は両側とも変更なしなので、マージと関係ない）。`apps/` 以外では 4 件。うち 3 件は develop の既存（`auth.service.spec.ts` の `applicationId`、`dev-seed.service.spec.ts` の `NODE_ENV` 読み取り専用）、1 件は新規（下の P-07：`students.service.spec.ts` が `desiredLessonsPerWeek` なしで DTO を作っている） |
| `npx tsc --noEmit -p tsconfig.build.json` | 最初は 1 件（面接日程調整の一覧が履歴書なしの型）→ P-10 の直しのあと 0 件 |
| `npx nest build` | 成功 |
| `npx jest` | 25 ファイル・147 件のうち **2 件失敗**、145 件成功（下記）。最初は 3 件失敗で、うち 1 件は P-11 のとおりサービス側を直して解消した |
| `npm run build:admin` | 成功（`tsc -b` と vite） |
| `npm run build:public` | 成功（Next.js、11ページ） |
| マイグレーション | 下の「マイグレーション」 |
| 起動確認（`node dist/main.js` ＋ PGlite） | 起動し、道筋は `meeting`（POST）と `meeting-url`（PATCH）の両方、`weekly-interviews`、`jobs/weekly-interview-reminder` を確認。履歴書＋候補日の応募、`weekly-interviews`（履歴書つき）、`meeting-url` の更新、確定日時なしの `meeting` が 400、月曜ジョブの呼び出しを確認。Google の実 API は呼んでいない |
| `npx eslint`（一部のフォルダ） | 7 件、うち自分のマージで増えたのは `teachers.service.ts` の整形 1 件。残りは CRLF の整形など既存・テストの `any` |

### 失敗したテスト

| テスト | 理由 |
| --- | --- |
| `src/mail/mail.service.from.spec.ts`「MAIL_FROMが未設定でMAIL_USERがnoreply@example.comの場合、差出人は「友達先生日本語会話教室応募管理 <MAIL_USER>」になる」 | run-001 のテスト（SPEC-003）。期待が「友達先生日本語会話教室応募管理 <…>」、serene の既定は「友達先生日本語会話教室 <…>」（P-04、P-06） |
| 同ファイル「…MAIL_USERがapply-admin@tomodachi.example.jpの場合…」 | 同じ |

テストは書き換えていない。

### マイグレーション

- 4 本：`20260620044300_init_supabase_postgresql`、`20260808051412_add_teacher_resume`（develop）、`20261016130000_add_interview_candidate_dates`、`20261121090000_add_lessons_and_meeting_event`（serene）。
- 同じ列・表を作るものはない（`TeacherApplication` の列は resumeUrl の任意化 / 候補日・確定日時 / meetingEventId で別々、表は `TeacherResume` と `WeeklyInterviewReminder` で別）。
- PGlite（リポジトリに入っている 0.4.1）で、空の DB に 4 本を日付順に当てて成功。`prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma` は差なし。
- すでに develop 側だけ当たっている DB（初期＋履歴書）に、残り 2 本を当てて成功。差なし。
- すでに main・serene 側だけ当たっている DB（初期＋候補日＋受講回数）に、**日付の古い履歴書の1本があとから**当たる場合も `migrate deploy` は成功。差なし（P-13）。

## 教室名の表記（run-001 と serene-hopper を並べたもの。どちらを残すかは決めていない）

プロトタイプでは人間の回答「serene 優先」に従い、ぶつかった所は serene の文言を残した。run-001 を反映するかは決めていない。

| ファイル | run-001（develop） | serene-hopper | プロトタイプで残したもの |
| --- | --- | --- | --- |
| `apps/admin/src/components/Layout.tsx`（見出し） | 友達先生日本語会話教室の応募管理 | 友達先生日本語会話教室 応募管理 | serene |
| `apps/public/app/layout.tsx` 題名 | 友達先生日本語会話教室 応募フォーム | 友達先生日本語会話教室 応募フォーム（同じ） | 同じ |
| `apps/public/app/layout.tsx` description | 先生・生徒の応募受付（run-001 は変えていない） | 友達先生日本語会話教室の先生・生徒の応募受付 | serene |
| `apps/public/app/page.tsx`（トップ） | 見出し「友達先生日本語会話教室 応募フォーム」 | 小さい見出し「友達先生日本語会話教室」＋見出し「応募フォーム」 | serene |
| `src/mail/mail.service.ts`（差出人の既定） | 友達先生日本語会話教室応募管理 <…> | 友達先生日本語会話教室 <…> | serene |
| `.env.example`（`MAIL_FROM`） | 友達先生日本語会話教室応募管理 <noreply@example.com> | 友達先生日本語会話教室 <noreply@example.com> | serene |
| `docs/deployment-aws-supabase.md`（`MAIL_FROM` の例） | 友達先生日本語会話教室応募管理 Dev <…> | 友達先生日本語会話教室 Dev <…> | serene |
| `docs/detailed-design.md`（`MAIL_FROM` の行） | 友達先生日本語会話教室応募管理 <…> | 変更なし（「塾応募管理」のまま） | **run-001 のまま**（serene が触っていないので自動で残り、コードの既定と食い違う）（P-05） |
| `apps/admin/index.html`（ブラウザのタブ） | `admin`（変更なし） | 友達先生日本語会話教室 管理画面 | serene |
| `AGENTS.md` 6行目 | 「塾 応募管理 API」のまま | `Application management system for 友達先生日本語会話教室 …` | serene |
| `src/teachers/teachers.service.ts`（Meet の予定の説明） | なし | 友達先生日本語会話教室 先生応募の面接 | serene（serene だけの文言） |
| `src/mail/mail.service.from.spec.ts`（run-001 のテスト） | 期待：友達先生日本語会話教室応募管理 <…> | なし | 失敗（P-06） |

どちらにもなく「塾」のまま残っているもの：`src/admin/totp.service.ts`、`src/main.ts`、`api-design-document.json`（run-001 の SPEC-005 で変えないと決めた3か所）、`docs/detailed-design.md`・`docs/screen-design.md` の題名（SPEC-004）。また serene が足した AWS の名前（`juku-dev-weekly-interview-reminder`、`NAME_PREFIX: juku-dev` など、`.github/workflows/deploy.yml`・`infra/dev/`）は「juku」を含む（見える文言ではない。どちらの SPEC にも入っていない）。

## 推測で決めた点

| # | 場所 | 決めた内容 | 推測した理由 | 業務の判断か（はい／いいえ／迷う） |
| --- | --- | --- | --- | --- |
| P-01 | 面接の Meet URL の登録（`teachers.controller.ts`、`teachers.service.ts`、`TeacherDetailPage.tsx`） | 両側のやり方を**両方残した**。develop は `PATCH :id/meeting-url`（確定日時なしで URL を登録し通知）と詳細画面の「Google Meet URL の登録」欄、serene は `POST :id/meeting`（確定日時が前提。Google で発行、または URL を手入力して登録）と詳細画面の「面接URLの発行と通知」欄。詳細画面に似た欄が2つ並ぶ。別の解き方：(A) serene のみ（develop の API と欄を消す。手入力の登録も確定日時が前提になる）、(B) develop のみ（Google 連携を使わない）、(C) 1つに統合（欄は1つ、確定日時の有無でどちらの API を呼ぶか分ける） | 「serene 優先」でも develop の #19 を壊さず残せるかを試す指示。同じ業務を2通りで持つのをやめるかどうかは決められない | **はい** |
| P-02 | 面接URLを応募者に知らせるメール・LINE（`notification-templates.ts`、`mail.service.ts`） | 両方の文面を残した。develop は「URL だけ」の案内（`buildTeacherMeetingUrlMailBody`、LINE、運営 LINE）、serene は「日時＋URL」の案内（`buildInterviewInvitationMailBody`、LINE、運営 LINE）。両方の欄を使うと、応募者に面接の案内が2通届く。別の解き方：文面を1つに統合する、片方の API では通知しない | P-01 の結果。どの文面を残すかは業務 | **はい** |
| P-03 | 通知の失敗の扱い（`teachers.service.ts` の `notifyMeeting`、`jobs.service.ts`） | 両側のまま。develop は LINE が失敗してもメールを送る（`runNotifications` で独立に実行、#decouple の考え方）。serene の `notifyMeeting` と月曜リマインドは順に送り、LINE が失敗するとメールが送られない（月曜リマインドは送信記録も残らず、呼び直すと再送）。別の解き方：serene の2か所も `runNotifications` に揃える | develop 側が意図して直した所に、serene 側の新しい経路が揃っていない。揃えるかは決めなかった | 迷う |
| P-04 | 教室名の表記（上の表） | ぶつかった所は serene の文言を残し、run-001 の表示名の変更は反映していない。run-001 の「画面は『友達先生日本語会話教室』、メールの差出人は『…応募管理』」という区別（SPEC-001〜003）が、serene の文言では無くなる（管理画面は「友達先生日本語会話教室 応募管理」、差出人は「友達先生日本語会話教室」） | 人間の回答「serene 優先。必要なら反映」。必要かどうかは人間が決める | 迷う |
| P-05 | `docs/detailed-design.md` の `MAIL_FROM` の行 | run-001 の文言「友達先生日本語会話教室応募管理」のままにした（serene が触っていないので自動で残った）。コードの既定（serene の文言）と食い違う。直すなら P-04 の決定に合わせる | 自動で入った | 迷う |
| P-06 | `src/mail/mail.service.from.spec.ts`（run-001 のテスト） | 2件失敗のまま。テストは書き換えていない。P-04 で run-001 を反映するなら通る、反映しないなら run-001 のテスト自体が要らなくなる（人間の確認が要る） | テストは書き換えない決まり | 迷う |
| P-07 | 生徒の受講希望回数（`create-student.dto.ts`） | serene の「必須（1〜7）」をそのまま残した。develop の既存の生徒データ・開発用データ（dev-seed）は値なし（DB の列は任意なので入る）。develop の既存テスト（`students.service.spec.ts`）は回数なしで DTO を作るので、`tsc` を通すと型エラー（jest は通る）。別の解き方：必須にしない（任意にする） | serene の仕様。必須にするのは業務の項目の判断 | **はい** |
| P-08 | 先生応募フォームの履歴書（`apps/public/app/apply/teacher/page.tsx`、`TeacherEditPage.tsx`） | develop の「履歴書をフォームで入力、履歴書 URL は任意（旧形式）」を残し、serene の「履歴書 URL の入力欄（必須）」は戻していない。serene 優先の例外にあたる（serene は URL 欄に触っておらず、develop が欄を消した変更が自動で効いた）。別の解き方：URL 欄も戻す | develop の機能を残すため。URL 欄を残すかは応募フォームの項目の判断 | **はい** |
| P-09 | 完了画面・運営通知の文面（`teacher/complete/page.tsx`、`student/complete/page.tsx`、`buildOperatorTeacherApplicationMessage`） | 両側の項目を並べた。先生の完了画面は「メールアドレス・LINE ボタン（develop）＋面接候補日（serene）」、生徒の完了画面は「メールアドレス（develop）＋受講希望回数（serene）」、運営 LINE は「履歴書: フォーム入力（管理画面で確認）（develop）＋面接候補日（serene）」 | 衝突の解き方として足し合わせた。表示の項目の出し方の好みの範囲 | いいえ |
| P-10 | 面接日程調整の一覧（`weekly-interviews.ts`、`teachers.service.ts`） | serene の一覧の API が、develop で必須になった `resume`（履歴書の内容）を持たない型でコンパイルが通らなかった。一覧の取得で履歴書も取り、返り値に履歴書を含めた。管理画面の一覧に履歴書の全項目（住所・電話番号・写真URL など）が載る。別の解き方：一覧には履歴書を含めない（型の `resume` を任意にして `null` を返す） | 型を通す一番小さい直し。載せる個人情報の量は管理画面のログイン済みの運営だけが見る | いいえ |
| P-11 | `issueMeeting` の返り値（`teachers.service.ts`） | `update` に `include: { resume: true }` を付けると serene のテスト（`update` の引数を固定）が失敗する。付けずに、先に取得した `resume` を返り値に使う（面接URLの発行では履歴書は変わらない） | テストを書き換えない決まり | いいえ |
| P-12 | `prisma/schema.prisma` | 両側の列・表をすべて残した。`TeacherApplication` の列の並びは serene の書き方に合わせた | 重複する列がなく、足し合わせるだけ | いいえ |
| P-13 | マイグレーションの順番 | 日付順（履歴書 20260808、候補日 20261016、受講回数 20261121）のまま。main・serene 側だけ当たった DB に、日付の古い履歴書の1本があとから当たる場合も、PGlite 上の `migrate deploy` は成功した。`migrate dev`・`migrate status`・本物の PostgreSQL（Supabase）での動きは確かめていない（調査が必要の1） | 日付を付け替えると、すでに当たった DB と履歴が合わなくなるので付け替えていない | いいえ |
| P-14 | 行末（CRLF／LF） | 衝突を解いたファイルは、残った行の多い方（CRLF か LF）に揃えた。serene は元々 CRLF のファイル 29 個を LF にして出しており、develop も 19 個が LF になっている。リポジトリ全体は CRLF 161、LF 75。行末をそろえる決めがない（`.gitattributes` なし）ので、次のマージでも同じ衝突が起きうる | 見た目の差分を増やさないため | いいえ |
| P-15 | `AGENTS.md`、`docs/deployment-aws-supabase.md` | develop と serene が別々に書いた節（起動・Docker・ECR／Swagger・ログイン／月曜リマインド）を、どちらも消さずに並べた。節の見出しが似ている（「Running」と「Running / smoke test」） | 文書なので足し合わせた | いいえ |

### 数のまとめ

- 推測した点：**15件**（P-01〜P-15）
- 業務の判断が「はい」：**4件**（P-01、P-02、P-07、P-08）
- 業務の判断が「迷う」：**4件**（P-03、P-04、P-05、P-06）
- 「いいえ」：7件（P-09〜P-15）

## 本番に出したあとに確かめること

このプロトタイプでは、外のサービスが決める値（公開のアドレス、サービスの ID など）を新しく書いていない。`.env.example` と docs の値は、両側が書いたものをそのまま残した。本番に出す前に、serene 側の次の値は実物と突き合わせが要る（serene が書いたもので、このプロトタイプでは確かめていない）：`GOOGLE_*`（OAuth の ID・リフレッシュトークン・カレンダー ID）、`CRON_SECRET` と App Runner の値、`infra/dev/weekly-interview-reminder.yml` の `ApiBaseUrl`、`ADMIN_APP_BASE_URL`。

## 調査が必要

ナレッジストア（`docs/knowledge/README.md`）に次の技術がない。プロトタイプでは判断していないが、本番の run に進める前に要る。

1. **Prisma 7.8**：適用済みのマイグレーションより日付の古いマイグレーションが、あとから入った DB での `migrate deploy`・`migrate status`・`migrate dev` の動き（PGlite 上の `migrate deploy` だけ成功を確認。本番の Supabase・本物の PostgreSQL では未確認）。使う場面：P-13（develop と serene の統合）。
2. **Google Calendar API v3 と Google Meet の URL 発行**：serene の `src/google/google-meet.service.ts` が使う `hangoutLink`・`conferenceData` の作り方、個人の Gmail のリフレッシュトークンで発行できるか、リフレッシュトークンの有効期限（テスト用アプリのまま使ったときの失効）、`sendUpdates` の動き。使う場面：P-01（Meet の発行を残すかの判断と、本番で動かすため）。実際の API は呼んでいない。
3. **AWS EventBridge Scheduler → カスタムバス → API destination（CloudFormation）**：serene の `infra/dev/weekly-interview-reminder.yml` の作り方と費用、OIDC ロールに付ける権限（`infra/dev/github-oidc-scheduler-policy.json`）。使う場面：月曜リマインドを本番に出すとき。実際にはデプロイしていない。
4. （参考）PGlite 0.4.1：確認に使った。チームのナレッジストアには「テスト用の PostgreSQL（PGlite 0.6.1）」の記事がある。版の範囲が違うので、この確認の結果はプロトタイプの目安にとどめる。
