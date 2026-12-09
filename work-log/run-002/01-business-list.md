# 業務一覧（run-002：develop と serene-hopper の統合）

この run の資料は、新しい業務の説明ではなく、2つのブランチのコードとコミット。両ブランチの機能を業務として並べ、どちらにあるか・同じ業務をどう違うやり方で行っているかを出した。

## 出典の書き方

| 略称 | 中身 |
| --- | --- |
| develop | `origin/develop`（e2ebd1e）。共通の祖先 271b8c2 から47コミット先。#13、#15〜#31、run-001（5c8fb24）を含む |
| serene | `origin/claude/serene-hopper-w8cv8g`（811b319）。`origin/main`（47e31bb）の上に d224a0e、4ea8d15、811b319 |
| main | `origin/main`（47e31bb）。PR #12、#32（a7a262c）を含む。serene は main を含むので、#32 は serene 側の機能。develop には #32 がない |
| 271b8c2 | 両ブランチの共通の祖先 |

出典は「ブランチ コミット ファイル」の形。コミットのない原型は「271b8c2」。調べ方：`git show <commit> --stat`、`git diff 271b8c2 <ブランチ> -- <path>`、`git show <ブランチ>:<path>`（作業ツリーは切り替えていない）。

## 業務

| # | 業務名 | 前の業務 | 次の業務 | 担当 | 場所 | きっかけ | 扱う物・帳票 | run | 出典 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B-01 | 先生が応募する | なし（入口） | B-02 | 応募する先生 | 公開サイト `/apply/teacher`（画面）、API `POST /api/v1/teachers/applications`、顔写真は `POST .../applications/photo`（develop） | 応募フォームの送信 | 先生応募（メール・氏名・年齢・勤務地・履歴書URL・質問）、履歴書の入力と顔写真（develop）、面接候補日（serene） | なし | develop 7d8fd8a `apps/public/app/apply/teacher/page.tsx` `src/teachers/dto/create-teacher.dto.ts` `src/teachers/dto/teacher-resume.dto.ts`、f74c482。serene（main a7a262c）`apps/public/app/apply/teacher/page.tsx` `src/teachers/interview-calendar.ts` |
| B-02 | 先生応募の受付を通知する（自動） | B-01 | B-03、B-04 | システム（自動） | サーバの自動の処理（`TeachersService.notifyNewApplication`） | B-01 の保存の直後 | 運営グループLINE「新規先生応募」、応募者への確認メール「【応募受付完了】」 | なし | develop be7dd31 `src/notification/notification-templates.ts` `src/mail/mail.service.ts`、cf10541 `src/teachers/teachers.service.ts`。serene（271b8c2 の原型）`src/teachers/teachers.service.ts` |
| B-03 | 先生がLINE連携する | B-02 | B-05（採用・不採用のLINE個別通知）、B-09 | 応募する先生 | 公開サイト `/line-link`（画面）、API `/api/v1/auth/line/*`、LINE ログイン | 完了画面のボタン、または確認メールのリンク（develop） | LINE の userId・表示名、公式アカウントの友だち追加URL（develop） | なし | develop f926d1c、60d0523、be7dd31、16de68f、8ef1c94、af05bc8 `src/auth/auth.controller.ts` `src/line/line.service.ts` `apps/public/app/line-link/*` `apps/public/components/AddOfficialAccount.tsx`。serene は変更なし（271b8c2 の基本の連携のみ） |
| B-04 | 運営が先生応募を確認・修正・削除する | B-02 | B-05、B-08 | 運営（管理者） | 管理画面 `/teachers`、`/teachers/:id`、`/teachers/:id/edit` | 運営がグループLINEの通知などを見て開く | 先生応募の一覧・詳細・編集、履歴書の表示（develop）、面接候補日・確定面接日時・面接URLの表示（serene） | なし | develop 7d8fd8a `apps/admin/src/pages/TeacherDetailPage.tsx` `TeacherEditPage.tsx`。serene（main a7a262c）`TeachersListPage.tsx` `TeacherEditPage.tsx`、serene d224a0e `TeacherDetailPage.tsx` |
| B-05 | 運営が選考ステータスを変更する（応募者へ通知） | B-04 | B-09（面接へ変更後）、終了（採用・不採用） | 運営（管理者） | 管理画面 `/teachers/:id`、API `PATCH .../applications/:id/status` | 運営の操作（確認ダイアログあり） | ステータス（未選考・面接・採用・不採用）、応募者へのメール・LINE（面接案内【面接のご案内】・採用【採用のお知らせ】・不採用【選考結果のお知らせ】） | なし | 両ブランチ `src/teachers/teachers.service.ts`（`updateStatus` `notifyStatusChange`）。develop cf10541 は通知を独立して実行する形に変えている |
| B-06 | 毎週月曜に面接日程の編集をお願いする（定期実行） | B-21 | B-07 | システム（自動） | サーバの自動の処理 `POST /api/v1/jobs/weekly-interview-reminder`（`x-cron-secret`） | 毎週月曜 9:00（日本時間）。serene は EventBridge Scheduler が起動 | 今週（月〜日）に面接候補日がある選考中（未選考・面接）の先生応募、運営グループLINE、運営メール（serene）、送信記録 `WeeklyInterviewReminder` | なし | main a7a262c `src/jobs/jobs.service.ts`（LINEのみ・応募者ごとのURL）。serene d224a0e `src/jobs/jobs.service.ts` `src/jobs/jobs.controller.ts` `src/notification/notification-templates.ts`（LINE＋メール・URL1つ）。develop には `src/jobs/` 自体がない |
| B-07 | 運営が面接日程調整ページで担当する応募者を選ぶ | B-06 | B-08 | 運営（管理者） | 管理画面 `/interviews?week=YYYY-MM-DD`、API `GET .../applications/weekly-interviews` | 月曜の通知のURLを開く（未ログインならログイン後にこのページへ戻る） | 対象週の応募者一覧、週の切り替え | なし | serene d224a0e `apps/admin/src/pages/InterviewsPage.tsx` `src/teachers/weekly-interviews.ts` `src/teachers/teachers.controller.ts`。develop になし |
| B-08 | 運営が面接候補日を確認し確定面接日時を入力する | B-07、B-04 | B-09 | 運営（管理者） | 管理画面 `/teachers/:id/edit#interview`、API `PUT .../applications/:id` | 運営の操作 | 面接候補日（追加・削除できる）、確定面接日時（日本時間） | なし | main a7a262c `apps/admin/src/pages/TeacherEditPage.tsx` `src/teachers/dto/update-teacher.dto.ts` `src/teachers/teachers.service.ts`。serene d224a0e は案内文に「保存後、詳細画面で Google Meet の URL を発行して…」を足しただけ。develop になし |
| B-09 | 運営が面接URLを用意して通知する | B-08（serene）、B-05（develop） | 面接当日（この資料の範囲外） | 運営（管理者） | 管理画面 `/teachers/:id`。develop は `PATCH .../applications/:id/meeting-url`、serene は `POST .../applications/:id/meeting` | 運営の操作 | 面接URL、Google カレンダーの予定と予定ID（serene）、応募者へメール＋LINE（連携済みの場合）、運営グループLINE | なし | develop cca5e2d `src/teachers/teachers.service.ts`（`updateMeetingUrl`）`apps/admin/src/pages/TeacherDetailPage.tsx`。serene d224a0e `src/teachers/teachers.service.ts`（`issueMeeting`）`src/google/google-meet.service.ts`、4ea8d15 |
| B-10 | TimeRex の予約通知から面接URLを保存して通知する | B-05（面接へ変更後） | 面接当日（範囲外） | TimeRex（外部）→システム | API `POST /api/v1/webhooks/timerex`（`x-webhook-secret`） | TimeRex の予約通知 | 面接URL、応募者へLINE（develop はメールも）、運営グループLINE | なし | 両ブランチ `src/webhooks/webhooks.service.ts`。develop cca5e2d がメール通知を足した |
| B-11 | 生徒が応募する | なし（入口） | B-12 | 応募する生徒 | 公開サイト `/apply/student`（画面）、API `POST /api/v1/students/applications` | 応募フォームの送信 | 生徒応募（メール・氏名・電話・国籍・質問）、受講希望回数（serene） | なし | serene d224a0e `apps/public/app/apply/student/page.tsx` `src/students/dto/create-student.dto.ts`。develop は 271b8c2 から変更なし（完了画面のみ変更。B-12 参照） |
| B-12 | 生徒応募の受付を通知する（自動） | B-11 | B-13 | システム（自動） | サーバの自動の処理（`StudentsService.notifyNewApplication`）、公開サイトの完了画面 | B-11 の保存の直後 | 運営グループLINE「新規生徒応募」（serene は受講希望回数つき）、生徒への確認メール（develop）、完了画面 | なし | develop 1bf7265 `src/students/students.service.ts` `src/mail/mail.service.ts` `apps/public/app/apply/student/complete/page.tsx`。serene d224a0e `src/notification/notification-templates.ts` `apps/public/app/apply/student/complete/page.tsx` |
| B-13 | 運営が生徒応募を確認・修正・削除する | B-12 | 終了 | 運営（管理者） | 管理画面 `/students`、`/students/:id/edit` | 運営がグループLINEの通知などを見て開く | 生徒応募の一覧・編集、受講希望回数（serene） | なし | serene d224a0e `apps/admin/src/pages/StudentsListPage.tsx` `StudentEditPage.tsx` `src/students/dto/update-student.dto.ts`。develop は変更なし |
| B-14 | 運営が管理画面にログインする（二段階認証を含む） | なし（入口） | B-04、B-07、B-13 ほか | 運営（管理者） | 管理画面 `/login`、`/login/mfa`、`/settings/mfa/*` | 運営の操作 | 管理者アカウント、二段階認証（TOTP）、ログイン後の戻り先（serene） | なし | develop 63df7a3（時計ずれ許容）、575fa0b（#13）`apps/admin/src/pages/MfaPage.tsx` `src/admin/totp.service.ts`。serene d224a0e `apps/admin/src/lib/auth.ts` `ProtectedRoute.tsx` `LoginPage.tsx` `MfaPage.tsx`。main 6d33a80（#12）は #13 と同じ内容 |
| B-15 | 運営が管理者ユーザーを追加する | B-14 | なし | 運営（管理者） | 管理画面 `/settings/users`、`/settings/users/new`、API `GET/POST /api/v1/admin/users` | 運営の操作 | 管理者アカウント（名前・メール・パスワード） | なし | develop 9912286、922c634 `src/admin/admin.service.ts` `apps/admin/src/pages/AdminUserCreatePage.tsx` `AdminUsersListPage.tsx`。serene になし |
| B-16 | 管理者が自分の名前・メール・パスワードを変更する | B-14 | なし | 運営（管理者） | 管理画面 `/settings`、API `PATCH /api/v1/admin/me` | 運営の操作 | 管理者アカウント | なし | develop bc960c9 `apps/admin/src/pages/SettingsPage.tsx` `src/admin/dto/update-admin-profile.dto.ts`。serene になし |
| B-17 | 教室名・表示名を画面とメールに出す | なし | なし | システム（表示） | 管理画面、公開サイト、メール差出人の既定、設定の例、設計書 | なし（常時） | 教室名の文言（管理画面の見出し・公開サイトの見出しと題名・メール差出人名ほか） | なし | develop 5c8fb24（run-001、`work-log/run-001/05-spec.md`）`apps/admin/src/components/Layout.tsx` `apps/public/app/page.tsx` `src/mail/mail.service.ts`。serene d224a0e 同じファイル |
| B-18 | 開発環境の起動時にテストデータを登録する | なし | なし | 開発者（自動） | API の起動時 `src/dev-seed/` | 開発環境の起動 | 先生応募・生徒応募・管理者のテストデータ | なし | develop 8fada92 `src/dev-seed/dev-seed.service.ts`。serene になし |
| B-19 | 検証環境にデプロイし、環境変数を設定する | なし | B-21 | 開発者 | GitHub Actions `.github/workflows/deploy.yml`、App Runner、S3・CloudFront、`docs/deployment-aws-supabase.md` | `develop` への push、または手動 | API イメージ（ECR）、環境変数、リポジトリの Secrets・Variables | なし | develop 922c634・3a0666a（#29）・f7c02c9（#31）・be9c771（ECR push）`.github/workflows/deploy.yml` `.github/workflows/ecr-push.yml` `scripts/aws/*`。serene 811b319 `.github/workflows/deploy.yml`（`deploy-scheduler` を追加） |
| B-20 | Google Meet 連携を設定する（一度だけ） | なし | B-09 | 開発者と教室の Google アカウントの持ち主 | Google Cloud、OAuth 2.0 Playground、API の環境変数 | 教室で Google Meet の自動発行を使い始めるとき | OAuth クライアント、リフレッシュトークン（`GOOGLE_*`） | なし | serene 4ea8d15 `docs/google-meet-setup.md` `.env.example`。develop になし |
| B-21 | 月曜リマインドを定期起動する仕組みを用意する（一度だけ） | B-19 | B-06 | 開発者 | AWS（CloudFormation・EventBridge Scheduler・API destination）、GitHub Secrets（`DEV_CRON_SECRET`）、OIDC ロールの権限追加 | 検証環境への初回のデプロイ | 定期起動のスタック `juku-dev-weekly-interview-reminder`、`CRON_SECRET` | なし | serene 4ea8d15 `infra/dev/weekly-interview-reminder.yml`、811b319 `infra/dev/github-oidc-scheduler-policy.json` `.github/workflows/deploy.yml`。main a7a262c の `docs/deployment-aws-supabase.md` は「EventBridge Scheduler が推奨」と書くだけで構成物なし。develop になし |

- 場所：業務を行う画面や道具
- run：この統合は1回の run で扱うため、すべて「なし」

## ブランチ別の比較

区分：develop のみ／serene のみ／両方・同じ／両方・違う。「serene は触っていない」は、serene 側が 271b8c2 から変えていない（統合のとき、同じ業務の同じ箇所での業務ルールの衝突はない）の意味。

| # | develop | serene | 区分 | 違いの中身 | 不明点 |
| --- | --- | --- | --- | --- | --- |
| B-01 | 履歴書をフォームに直接入力（学歴・職歴・資格・志望動機など）、顔写真を Supabase Storage に保存（JPEG/PNG/WebP・5MBまで）。履歴書URLは任意（旧形式）。面接候補日の選択なし | 履歴書URLが必須。面接候補日（任意）を選べる（応募日の14日後以降で最初の月曜〜日曜の7日間）。履歴書フォーム・顔写真なし | 両方・違う | 同じ画面・同じ API に、別々の項目を足している（履歴書入力＋写真 vs 面接候補日）。履歴書URLの必須・任意が逆 | U-14、U-15 |
| B-02 | 確認メールに LINE 登録リンク（`PUBLIC_SITE_URL` があるとき）。LINE が失敗してもメールを送る（独立実行）。運営LINEの履歴書欄は「フォーム入力（管理画面で確認）」がありうる | 271b8c2 のまま（リンクなし、LINE→メールの順に送る）。差出人の既定名が違う（B-17） | 両方・違う | serene は触っていない。develop の変更が残るかは、「develop のみの機能を残す」前提の確認（U-13） | U-13、U-17 |
| B-03 | 公式アカウントの友だち追加の案内、確認メールから再開、同じメールの複数応募でも正しい応募へ保存 | 271b8c2 の基本の連携のみ | 両方・違う | serene は触っていない | U-13 |
| B-04 | 履歴書の表示、履歴書URLを任意に。管理画面の編集画面に履歴書の入力欄はない（API の `PUT` は履歴書を受け付ける） | 一覧に「面接候補日」列、編集画面に面接日程、詳細画面に面接URL・確定面接日時 | 両方・違う | 同じ画面（`TeacherDetailPage.tsx` `TeacherEditPage.tsx`）に別々の表示を足している。develop は CRLF のまま、serene は LF に変換している | U-15 |
| B-05 | 通知を独立して実行（LINE が失敗してもメールを送る） | 271b8c2 のまま（順番に送る） | 両方・違う | serene は触っていない。メールとLINEの文面は両方同じ | U-13、U-16 |
| B-06 | なし | main：LINE のみ、応募者ごとのURLを並べたメッセージを複数送る。serene：LINE とメール、URLは面接日程調整ページ1つ。送信記録は両方で `WeeklyInterviewReminder`（週ごとに1回、`?force=true` で再送） | serene のみ | main #32 と serene の違い：文面（「今週の面接日程を日曜日までに編集をお願いいたします。」は同じ）、メール追加、URLが1つ、起動に EventBridge を用意。レスポンスの項目が変わった（`messageCount` が消え、`mailRecipientCount`・`scheduleUrl` が増えた） | U-04、U-19、U-20 |
| B-07 | なし | あり | serene のみ | 担当する応募者の選択は保存されない（画面の遷移だけ） | U-23 |
| B-08 | なし | あり（main #32） | serene のみ | — | なし |
| B-09 | `PATCH .../meeting-url`：運営が URL を手入力。確定面接日時は不要。メール【面接URLのご案内】（URLのみ）、LINE、運営LINE「面接URL登録」。通知の独立実行 | `POST .../meeting`：確定面接日時が前提。Google Meet の URL を自動発行（未設定のときは手入力 URL を指定）。メール【面接日程のご案内】（日時＋URL）、応募者LINE、運営LINE「面接URL発行」。再発行は同じ予定の日時を更新して同じURLで再通知。Google からの招待メールは既定で送らない | 両方・違う | 同じ業務を別のやり方で行う。同じ画面の同じ位置（`TeacherDetailPage.tsx`）に別のフォームがある。メール件名・本文・運営LINEの文面が違う | U-07、U-10〜U-12、U-16、U-18 |
| B-10 | TimeRex の通知で、応募者へメールも送る | LINE のみ（271b8c2 のまま） | 両方・違う | serene は触っていない | U-09 |
| B-11 | なし（271b8c2 のまま） | 受講希望回数（週1〜7回）を必須で選ぶ | serene のみ | — | U-05 |
| B-12 | 生徒へ確認メール、完了画面に「確認メールをお送りしました」とメールアドレスを表示 | 運営LINEに「受講希望回数: 週N回」、完了画面に受講希望回数を表示。確認メールなし | 両方・違う | 同じ関数（`notifyNewApplication`）と同じ完了画面を別々に変えている。業務の食い違いはなく、両立できる | U-05、U-06 |
| B-13 | なし（271b8c2 のまま） | 一覧に受講希望回数の列、編集で選べる（未入力にもできる） | serene のみ | — | U-05 |
| B-14 | MFA 画面のエラー表示（サーバのメッセージをそのまま出す）、TOTP の時計ずれ許容 | ログイン前に開こうとしたページを保存し、ログイン後に戻す | 両方・違う | 同じファイル（`MfaPage.tsx`）に別々の変更。業務の食い違いはない | なし |
| B-15 | あり | なし | develop のみ | — | U-13、U-19 |
| B-16 | あり | なし | develop のみ | — | U-13 |
| B-17 | run-001 の文言：管理画面「友達先生日本語会話教室の応募管理」、公開サイトの見出し・題名「友達先生日本語会話教室 応募フォーム」、メール差出人の既定「友達先生日本語会話教室応募管理 <…>」 | 管理画面「友達先生日本語会話教室 応募管理」と `index.html` の題名「友達先生日本語会話教室 管理画面」、公開サイトの見出しは2段（「友達先生日本語会話教室」＋「応募フォーム」）、説明文「友達先生日本語会話教室の先生・生徒の応募受付」、メール差出人の既定「友達先生日本語会話教室 <…>」 | 両方・違う | 下の表のとおり。「塾」を残している箇所（API の題名、二段階認証の名前、設計書の題名）は両方で同じ | U-01、U-02、U-03 |
| B-18 | あり（開発環境の起動時） | なし | develop のみ | — | U-13 |
| B-19 | App Runner が RUNNING になるのを待つ、管理者向け API のスモーク確認、admin・public が `deploy-api` の後に動く、ECR への手動 push の手順 | `deploy-scheduler` ジョブを追加（`deploy-api` の後。`DEV_CRON_SECRET` がなければ警告を出して飛ばす） | 両方・違う | 同じファイル（`deploy.yml`）の別の箇所を変えている | U-25 |
| B-20 | なし | あり | serene のみ | — | U-27 |
| B-21 | なし | あり（検証環境のみ。本番は「システムの cron と curl でもよい」と書くだけ） | serene のみ | — | U-25、U-26 |

### 教室名・表示名の文言の比較（B-17）

| 箇所 | develop（run-001） | serene | 271b8c2 | 出典 |
| --- | --- | --- | --- | --- |
| 管理画面の見出し `Layout.tsx` | 友達先生日本語会話教室の応募管理 | 友達先生日本語会話教室 応募管理 | 塾 応募管理 | develop 5c8fb24、serene d224a0e |
| 管理画面のタブの題名 `apps/admin/index.html` | 変更なし（admin） | 友達先生日本語会話教室 管理画面 | admin | serene d224a0e |
| 公開サイトのトップの見出し `page.tsx` | 友達先生日本語会話教室 応募フォーム（1行） | 「友達先生日本語会話教室」（小見出し）＋「応募フォーム」（見出し） | 塾 応募フォーム | 同上 |
| 公開サイトの題名 `layout.tsx` | 友達先生日本語会話教室 応募フォーム | 同じ | 塾 応募フォーム | 同上 |
| 公開サイトの説明文 `layout.tsx` | 先生・生徒の応募受付（変更なし） | 友達先生日本語会話教室の先生・生徒の応募受付 | 先生・生徒の応募受付 | serene d224a0e |
| メール差出人の既定 `mail.service.ts`（`MAIL_FROM` 未設定時） | 友達先生日本語会話教室応募管理 <MAIL_USER> | 友達先生日本語会話教室 <MAIL_USER> | 塾応募管理 <MAIL_USER> | 同上 |
| `.env.example` の `MAIL_FROM` | 友達先生日本語会話教室応募管理 <noreply@example.com> | 友達先生日本語会話教室 <noreply@example.com> | 塾応募管理 <…> | 同上 |
| `docs/deployment-aws-supabase.md` の `MAIL_FROM` | 友達先生日本語会話教室応募管理 Dev <…> | 友達先生日本語会話教室 Dev <…> | 塾応募管理 Dev <…> | 同上 |
| `docs/detailed-design.md` の `MAIL_FROM` の例 | 友達先生日本語会話教室応募管理 <…>（1139行） | 変更なし（「塾応募管理 <…>」が残る、1060行） | 塾応募管理 <…> | develop 5c8fb24 |
| `AGENTS.md` の冒頭 | 変更なし（「塾 応募管理 API」） | 書き直し（「友達先生日本語会話教室」、3つのアプリ、PostgreSQL 前提） | 塾 応募管理 API | serene 4ea8d15 |
| Google カレンダーの予定の説明 | なし | 「友達先生日本語会話教室 先生応募の面接」 | なし | serene d224a0e `src/teachers/teachers.service.ts` |
| テスト `src/mail/mail.service.from.spec.ts` | あり（差出人の既定が「友達先生日本語会話教室応募管理 <…>」であることを確かめる3件） | なし | なし | develop 2562140 |
| 両方で変えていない（「塾」のまま） | `src/main.ts`、`api-design-document.json`、`src/admin/totp.service.ts`、`docs/*.md` の題名 | 同じ | 同じ | 両ブランチ |

## 中心のエンティティの状態変化

| エンティティ | 状態の変化 | 変える業務 |
| --- | --- | --- |
| 先生応募（ステータス） | 未選考（PENDING）→ 面接（INTERVIEW）→ 採用（HIRED）／不採用（REJECTED）。未選考に戻す操作もある（確認文言あり）。両ブランチで同じ | B-01（作る）、B-05（変える） |
| 先生応募（LINE連携） | 未連携（lineUserId なし）→ 連携済み | B-03 |
| 先生応募（面接日程）【serene のみ】 | 面接候補日なし → 候補日あり（応募時）→ 運営が追加・削除 → 確定面接日時なし → あり | B-01、B-08 |
| 先生応募（面接URL） | 面接URLなし → あり。develop は TimeRex か運営の手入力、serene は TimeRex か Google Meet 発行か手入力。serene は予定ID（meetingEventId）も持ち、再発行は同じ予定を更新 | B-09、B-10 |
| 週ごとのリマインド送信記録【serene のみ】 | なし → その週に送信済み（同じ週は再送しない。`force` で再送し送信日時を更新） | B-06 |
| 生徒応募 | 状態は持たない（作る・修正・削除のみ）。serene は受講希望回数が追加された | B-11、B-13 |
| 管理者アカウント | 作成 → 二段階認証の有効・無効、名前・メール・パスワードの変更（develop）。初回起動時に環境変数から1件作る | B-14、B-15、B-16、B-19 |

## 不明点

人間の回答「serene-hopper 優先。run-001 の表示名の変更は必要なら反映、不要なら無しでよい」（`work-log/run-002/00-assignment.md`）だけで決まるものを A、それでは決まらないものを B、資料から読み取れないものを C に分ける。どれも自分では決めていない。A の「決まり方」は回答の読み方の案であり、確定ではない。

### A. 人間の回答だけで決まるもの

develop に対応する機能がない、または同じ文言の衝突で、「serene 優先」で片づく。

| # | 内容 | 出典 | 種類（食い違い／読み取れない／推測で補った） |
| --- | --- | --- | --- |
| U-01 | 教室名の文言の衝突（B-17 の表の「管理画面の見出し」「公開サイトのトップの見出し」「メール差出人の既定」「`.env.example` と `docs/deployment-aws-supabase.md` の `MAIL_FROM`）。決まり方：serene の文言を残す。develop の run-001 の文言（「…の応募管理」「…応募管理 <…>」）は「必要なら反映」にあたる。必要かどうかは U-08 | develop 5c8fb24、serene d224a0e、`work-log/run-002/00-assignment.md` | 食い違い |
| U-02 | serene が足した表記（`apps/admin/index.html` の題名、公開サイトの説明文、`AGENTS.md` の冒頭、Google カレンダーの予定の説明）は develop に対応する変更がない。決まり方：serene をそのまま取り込む | serene d224a0e、4ea8d15 | 食い違い |
| U-03 | 「塾」を残している箇所（API の題名、二段階認証の名前、設計書の題名）は両ブランチで同じで、衝突しない。run-001 の決定事項3・6と同じ扱いでよいか。決まり方：そのまま | `work-log/run-001/05-spec.md`、両ブランチ | 推測で補った |
| U-04 | 月曜の面接日程リマインド：develop にはない。main #32（LINEのみ・応募者ごとのURL）と serene（LINE＋メール・URL1つ・EventBridge）の違いは、serene 側が main の続きの変更。決まり方：serene を残す（B-06、B-07、B-21） | main a7a262c、serene d224a0e・4ea8d15・811b319 | 食い違い |
| U-05 | 生徒の受講希望回数（週1〜7回、応募フォームで必須）：develop にない。決まり方：serene を残す。範囲「1〜7」と「必須」の根拠は、コミットメッセージの記述（「週あたり 1〜7 回」）以外に資料がない | serene d224a0e `src/students/dto/create-student.dto.ts` | 読み取れない |

### B. 回答だけでは決まらないもの（業務の判断が要る。人間に確認する）

develop にしかない機能と serene の機能が重なる、または serene 優先をどう読むかで結果が変わるところ。

| # | 内容 | 出典 | 種類（食い違い／読み取れない／推測で補った） |
| --- | --- | --- | --- |
| U-06 | 生徒応募の完了画面・確認メール：develop は「確認メールをお送りしました」とメールアドレスを表示し、生徒へ確認メールを送る。serene は受講希望回数を表示し、運営LINEに載せる。両立できるが、確認メールの本文と完了画面に受講希望回数を載せるかは資料にない | develop 1bf7265、serene d224a0e | 読み取れない |
| U-07 | 面接URLの登録方法（B-09）：develop の `PATCH .../meeting-url`（運営が手入力。確定面接日時は不要）と、serene の `POST .../meeting`（Google Meet を自動発行、または手入力。確定面接日時が必須）が同じ業務を別のやり方で行う。統合後に、(a) 両方の入口と画面を残す、(b) serene のみ（手入力は serene の `meetingUrl` 指定で足りる）、のどちらにするか | develop cca5e2d `src/teachers/teachers.controller.ts`、serene d224a0e `src/teachers/teachers.controller.ts` `src/teachers/dto/issue-meeting.dto.ts` | 食い違い |
| U-08 | run-001 の反映の要否：serene に同じ箇所の別文言があるものは U-01 で serene が採られる。serene にない run-001 の変更は、(1) `docs/detailed-design.md` の `MAIL_FROM` の例（serene は「塾応募管理」のまま）、(2) テスト `src/mail/mail.service.from.spec.ts`（差出人の既定が「…応募管理 <…>」であることを確かめる。serene のコードの既定は「…教室 <…>」なので、そのままでは失敗する）、(3) `work-log/run-001/`。「必要なら反映」の「必要」を誰がどう決めるか、(2) のテストを変更・削除してよいか（既存のテストの変更は人間に確認する決まり）が資料にない | develop 5c8fb24・2562140、serene d224a0e、`CLAUDE.md`「全員が守ること」3 | 食い違い |
| U-09 | TimeRex の予約通知で応募者へメールも送る（develop）かどうか。TimeRex を今も使っているかが資料にない | develop cca5e2d `src/webhooks/webhooks.service.ts` | 読み取れない |
| U-10 | 面接URLの通知の文面：develop の件名【面接URLのご案内】・本文はURLのみ・運営LINE「面接URL登録」と、serene の件名【面接日程のご案内】・日時＋URL・運営LINE「面接URL発行」。どちらの件名・本文・LINEの文面にするか | develop `src/notification/notification-templates.ts`、serene `src/notification/notification-templates.ts` | 食い違い |
| U-11 | 確定面接日時を入れずに面接URLを通知する運用（develop）を残すか。serene は確定面接日時がないと「確定面接日時を保存してから面接URLを発行してください」で失敗する | develop cca5e2d、serene d224a0e `src/teachers/teachers.service.ts`（`issueMeeting`） | 食い違い |
| U-12 | 面接URLが3経路（TimeRex、運営の手入力、Google Meet 発行）で同じ列に入る。すでにURLがある応募へ再登録・再発行したときの扱い：develop は上書き、serene は予定ID があれば同じ予定の日時を更新して同じURL、なければ新しい予定を作ってURLが変わる。どれを優先するか資料にない | develop `updateMeetingUrl`、serene `issueMeeting` `src/google/google-meet.service.ts` | 読み取れない |
| U-13 | develop にしかなく serene と重ならない機能（#16 テストデータ登録、#17 履歴書入力と顔写真、#20〜#25 LINE 導線と確認メールのリンク、#26 生徒の確認メール、#27〜#30 管理者の追加・プロフィール変更、#31 App Runner の待ち、ECR への push）を、統合後も残す前提でよいか。人間の回答「serene 優先」は重なるところについての言葉と読んだが、全部 serene にそろえる意味にも読める | `work-log/run-002/00-assignment.md`、develop #16〜#31 | 推測で補った |
| U-14 | 先生応募フォームの重なり（B-01）：develop の履歴書フォーム入力・顔写真と、main #32（serene）の面接候補日が、同じ画面（`apps/public/app/apply/teacher/page.tsx`）・同じ API（`create-teacher.dto.ts`）・同じ完了画面にある。両方を載せる前提でよいか。画面での並び順、完了画面に面接候補日を出すかも資料にない | develop 7d8fd8a、main a7a262c | 食い違い |
| U-15 | 履歴書URLの扱い：develop は任意（履歴書フォーム入力に移行）、serene（main）は必須のまま、DB でも develop は任意・serene は必須。「serene 優先」で必須に戻すと、履歴書フォームだけで応募する今の運用ができなくなる。どちらにするか | develop 7d8fd8a `prisma/schema.prisma` `apps/public/app/apply/teacher/page.tsx`、serene `prisma/schema.prisma` | 食い違い |
| U-16 | 面接URLの通知を、LINE が失敗してもメールが送られるようにするか。develop は「LINE 失敗でもメールを送る」方針（cf10541、`runNotifications`）。serene の新しい通知は順番に送る：月曜リマインドは運営LINE→メールの順で、LINE が失敗するとメールが送られず送信記録も残らない。面接URLの通知も応募者LINE→運営LINEの順 | develop cf10541 `src/teachers/teachers.service.ts`、serene d224a0e `src/jobs/jobs.service.ts` `src/teachers/teachers.service.ts` | 食い違い |
| U-17 | 先生応募の確認メールの LINE 登録リンク（develop）と、serene の通知：serene は確認メールを変えていない。リンクを残す前提でよいか（U-13 に含まれるが、メールの文面が業務ルールなので別に確認する） | develop be7dd31 `src/notification/notification-templates.ts` | 推測で補った |
| U-18 | 面接URLの通知先：develop は応募者メール＋LINE（連携済み）＋運営グループLINE。serene は同じ3つ（`notify=false` で通知なしにもできる）。通知なしの操作を残すか | serene d224a0e `src/teachers/dto/issue-meeting.dto.ts` | 読み取れない |
| U-19 | 月曜リマインドのメール送り先：`OPERATOR_NOTIFICATION_EMAILS` が未設定のとき、管理者アカウント全員（`AdminUser` の全件）へ送る。develop の管理者追加（#27）・プロフィール変更（#30）が入ると、追加した管理者全員に届く。これでよいか | serene d224a0e `src/jobs/jobs.service.ts`、develop 9912286・bc960c9 | 読み取れない |
| U-20 | リマインドの対象の食い違い（serene の内側）：コントローラの説明は「未確定応募（未選考・面接実施）」だが、コードは確定面接日時の有無を見ず、ステータスと今週の面接候補日だけで選ぶ。確定済みの応募者も今週に候補日があれば対象になる。どちらが正か | serene d224a0e `src/jobs/jobs.controller.ts` `src/teachers/weekly-interviews.ts` | 食い違い |

### C. 資料から読み取れないもの（業務の判断ではなく、事実の確認）

| # | 内容 | 出典 | 種類（食い違い／読み取れない／推測で補った） |
| --- | --- | --- | --- |
| U-21 | 既存の生徒応募（受講希望回数なし）は null のまま。管理画面では「—」「未入力」で表示・編集できる。作成時は必須、更新時と DB は任意。この扱いでよいか | serene d224a0e `prisma/schema.prisma` `src/students/dto/update-student.dto.ts` | 読み取れない |
| U-22 | INTERVIEW に変えたときのメール「面接のご案内をお送りします。日程調整用のリンクをご確認ください」にはリンクが載っていない（両ブランチ同じ）。新しい流れ（候補日→確定→面接URL通知、serene）や TimeRex との関係が資料にない | 両ブランチ `src/notification/notification-templates.ts`（`buildTeacherInterviewMailBody`） | 読み取れない |
| U-23 | 管理画面の「担当する応募者を選ぶ」（B-07）は記録されない。担当者が残らなくてよいか | serene d224a0e `apps/admin/src/pages/InterviewsPage.tsx` | 読み取れない |
| U-24 | マイグレーションの適用状況：develop は `20260808051412_add_teacher_resume`、serene は `20261016130000_add_interview_candidate_dates`（main #32）と `20261121090000_add_lessons_and_meeting_event`。新規のDBなら日付順（20260808 → 20261016 → 20261121）で適用できるが、検証環境・本番にどれが適用済みか（特に main の 20261016130000）が資料にない | develop・serene `prisma/migrations/` | 読み取れない |
| U-25 | 検証環境の準備済みの状況：`DEV_CRON_SECRET`、OIDC ロールへの権限追加（`infra/dev/github-oidc-scheduler-policy.json`）、App Runner の `CRON_SECRET`・`ADMIN_APP_BASE_URL`・`OPERATOR_NOTIFICATION_EMAILS`・`GOOGLE_*`、develop の `deploy.yml`（`deploy-admin`・`deploy-public` が `deploy-api` の後に動く）と serene の `deploy-scheduler` の並び | serene 811b319、`docs/deployment-aws-supabase.md` | 読み取れない |
| U-26 | 本番の月曜起動：serene は検証環境の構成だけ。本番（ConoHa VPS）は「システムの cron と curl でもよい」と書くだけで、構成・担当が資料にない | serene 4ea8d15 `docs/deployment-aws-supabase.md` | 読み取れない |
| U-27 | Google Meet 連携の設定が済んでいるか（教室の Google アカウント、OAuth 同意画面の公開）。未設定のとき管理画面は手入力で使える。応募者が別の Google アカウントのとき「参加をリクエスト」になり主催者が承認する、という運用の担当が資料にない | serene 4ea8d15 `docs/google-meet-setup.md` | 読み取れない |
| U-28 | 設計書：serene の `docs/detailed-design.md`・`docs/screen-design.md` は、新しい機能（`POST .../meeting`、`weekly-interviews`、`/interviews`、受講希望回数）を説明していない（main #32 の分だけ）。develop の設計書は develop の機能分を更新済み。統合後の設計書をどう直すかが資料にない | serene・develop `docs/detailed-design.md` `docs/screen-design.md` | 読み取れない |
| U-29 | `AGENTS.md`：serene は全面的に書き直した。develop は Docker・ECR の手順（5行）を足した（be9c771）。serene 優先だと Docker・ECR の行が消えるが、その手順の `package.json` のスクリプトや `scripts/aws/` は残る | develop be9c771 `AGENTS.md`、serene 4ea8d15 `AGENTS.md` | 食い違い |

## 推測した点

- 【推測】「両ブランチで変えていない、または片方だけが変えた箇所」は衝突しない、とみなして区分を付けた（B-02、B-03、B-05、B-10 の「serene は触っていない」）。実際に衝突するかは implementer の試しのマージ（03）が確かめる。
- 【推測】公開サイトの「先生応募」で面接候補日を選ぶ機能（main #32）は serene の機能として扱った。`origin/main` は develop にない、というマネージャーの確認（`work-log/run-002/00-assignment.md`）による。
- 【推測】B-17 を「業務」として並べた。教室名の表示は画面・メールの文言であり業務ではないが、課題が文言の食い違いを挙げているため。
- 【推測】B-19〜B-21（デプロイと設定）を業務として並べた。月曜リマインドの起動方法（課題が挙げている）が、ここで決まるため。
- 【推測】U-13 で、人間の回答「serene 優先」を「重なるところだけ serene を採る」と読んだ。
- 【推測】B-10（TimeRex の予約通知）は、271b8c2 にあり両ブランチに残っている業務として、変更の有無だけを比べた。TimeRex を今も使っているかは U-09。

## 補足（事実）

- serene は、33ファイルで改行コードを CRLF から LF に変換している（origin/main との比較。`git diff origin/main origin/claude/serene-hopper-w8cv8g` で全行が変更に見える。`--ignore-cr-at-eol` を付けると実際の変更だけが見える）。マネージャーの確認「26ファイルでぶつかる」に、改行コードの違いによる衝突が含まれている可能性がある。
- 両ブランチで同じファイルを変えているもの（271b8c2 から見て）は31ファイル：`.env.example`、`.github/workflows/deploy.yml`、`AGENTS.md`、管理画面（`App.tsx` `Layout.tsx` `api.ts` `types.ts` `MfaPage.tsx` `TeacherDetailPage.tsx` `TeacherEditPage.tsx`）、公開サイト（`apply/student/complete/page.tsx` `apply/teacher/complete/page.tsx` `apply/teacher/page.tsx` `layout.tsx` `page.tsx` `lib/types.ts`）、`docs/*.md`、`prisma/schema.prisma`、`src/app.module.ts`、`src/mail/mail.service.ts`、`src/notification/notification-templates.ts`、`src/students/*`、`src/teachers/*`。
