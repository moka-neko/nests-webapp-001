# CRUDマトリクス（run-002：develop と serene-hopper の統合）

業務のID（B-01〜B-21）は `01-business-list.md` のもの。出典の略称（develop、serene、main、271b8c2）も同じ。データは `prisma/schema.prisma` のモデルと項目。DB に入らないもの（計算で出す値、外部サービス、環境変数）も、統合で食い違いが出るので行に入れた。

## 出口

出口は「最後の業務」から見た、人が見る画面、メール、LINE、外部サービス、定期実行。ブランチの欄：両＝両方にある、D＝develop のみ、S＝serene のみ。

| 出口 | 種類（画面／帳票／連携） | 使う人 | 必要なデータ項目 |
| --- | --- | --- | --- |
| X-01 管理画面 先生応募一覧 `/teachers`（両） | 画面 | 運営 | submittedAt、nameKanji、email、workLocation、status、lineUserId（連携済み・未連携）、meetingUrl、【S】interviewCandidateDates。出典：serene `apps/admin/src/pages/TeachersListPage.tsx`（main a7a262c） |
| X-02 管理画面 先生応募詳細 `/teachers/:id`（両） | 画面 | 運営 | 先生応募の全項目、【D】履歴書の入力項目・顔写真・履歴書URLの「—」表示、【S】interviewScheduledAt・meetingEventId（「再発行」の表示の分岐）・面接URLの発行ボタン、【D】面接URLの手入力欄。出典：develop `TeacherDetailPage.tsx`、serene `TeacherDetailPage.tsx` |
| X-03 管理画面 先生応募編集 `/teachers/:id/edit`（両） | 画面 | 運営 | nameKanji、nameKatakana、age、workLocation、resumeUrl、questions、【S】interviewCandidateDates、interviewScheduledAt。email は変更できない（`disabled`） |
| X-04 管理画面 面接日程調整 `/interviews`（S） | 画面 | 運営 | 対象週（計算）、nameKanji、status、interviewCandidateDates、interviewScheduledAt、meetingUrl。出典：serene `InterviewsPage.tsx` |
| X-05 管理画面 生徒応募の一覧・編集（両） | 画面 | 運営 | 生徒応募の全項目、【S】desiredLessonsPerWeek。email は変更できない |
| X-06 管理画面 管理者一覧・追加・設定（D） | 画面 | 運営 | 管理者の name、email、totpEnabled、createdAt。出典：develop `AdminUsersListPage.tsx` `SettingsPage.tsx` |
| X-07 公開サイト 先生応募の完了画面（両） | 画面 | 応募する先生 | id、submittedAt、email、【S】interviewCandidateDates、【D】id（LINE 連携のリンクに付ける） |
| X-08 公開サイト 生徒応募の完了画面（両） | 画面 | 応募する生徒 | id、submittedAt、name、【D】email、確認メール案内、【S】desiredLessonsPerWeek |
| X-09 公開サイト LINE 連携の完了・エラー画面（両） | 画面 | 応募する先生 | lineDisplayName、【D】友だち追加の案内（addFriendUrl、friendFlag）、email、applicationId |
| X-10 メール 先生への確認メール【応募受付完了】（両） | 帳票（メール） | 応募する先生 | email、MAIL_FROM、【D】id と PUBLIC_SITE_URL（LINE 登録リンク） |
| X-11 メール 生徒への確認メール【応募受付完了】（D） | 帳票（メール） | 応募する生徒 | email、MAIL_FROM |
| X-12 メール 先生への面接関連（【面接のご案内】【採用のお知らせ】【選考結果のお知らせ】、面接URL・日程）（両） | 帳票（メール） | 応募する先生 | email、status、meetingUrl。【D】件名【面接URLのご案内】は URL のみ。【S】件名【面接日程のご案内】は nameKanji、interviewScheduledAt、meetingUrl。TimeRex の通知では【D】メールも送る |
| X-13 メール 運営への月曜リマインド【面接日程の編集のお願い】（S） | 帳票（メール） | 運営 | 送り先（OPERATOR_NOTIFICATION_EMAILS、なければ AdminUser の email）、面接日程調整URL（ADMIN_APP_BASE_URL と weekStart）、MAIL_FROM |
| X-14 LINE 運営グループ（両） | 連携 | 運営 | 新規先生応募（nameKanji、email、resumeUrl）、新規生徒応募（name、email、phoneNumber、【S】desiredLessonsPerWeek）、面接URL（【D】登録、【S】発行：nameKanji、interviewScheduledAt、meetingUrl）、TimeRex 予約（guestName、meetingUrl）、【S】月曜リマインド（面接日程調整URL）。LINE_CHANNEL_ACCESS_TOKEN、LINE_GROUP_ID |
| X-15 LINE 応募者個別（両） | 連携 | 応募する先生 | lineUserId、meetingUrl、採用・不採用、【S】nameKanji、interviewScheduledAt |
| X-16 定期実行 `POST /api/v1/jobs/weekly-interview-reminder`（S。main の原型あり） | 連携 | システム（EventBridge Scheduler が起動） | CRON_SECRET、対象週、先生応募の対象（status、interviewCandidateDates）、WeeklyInterviewReminder（weekStart、applicantCount、sentAt）、起動スケジュール（毎週月曜 9:00 日本時間） |
| X-17 Google カレンダーと Google Meet（S） | 連携 | 運営、応募する先生 | nameKanji、email（出席者）、interviewScheduledAt、meetingEventId、GOOGLE_*、所要時間（INTERVIEW_DURATION_MINUTES） |
| X-18 Supabase Storage（D） | 連携 | 応募する先生 | 顔写真のファイル、SUPABASE_* |
| X-19 教室名の表示（両） | 画面・帳票（メール） | 全員 | 教室名の文言（B-17 の表） |

## マトリクス

列は業務一覧の業務ID、行はデータ項目。C=作る、R=読む、U=変える、D=消す、?=作る業務が見つからない。

読み方：
- セルの「D:」は develop のみ、「S:」は serene のみ（main の #32 を含む）。何も付いていないセルは両ブランチで同じ。
- 応募の記録に後から追記する項目（lineUserId など）は、最初に値を入れる業務を C とする。
- 「ブランチ」の欄は、その行の項目がどちらのブランチにあるか（両／D／S）。
- 先生応募・生徒応募の削除（D）は、B-04、B-13 の業務で行う。表を見やすくするため、行は項目ごとにして削除は省いた。履歴書（TeacherResume）は応募の削除で一緒に消える（`onDelete: Cascade`）。
- updatedAt は Prisma が自動で更新するため、行に入れていない。
- 履歴書の入力項目の変更（U）は、API の `PUT` では受け付けるが、管理画面の編集画面には入力欄がない（develop `TeacherEditPage.tsx`）。そのため B-04 は R のみにした。

| データ項目 | エンティティ | ブランチ | B-01 | B-02 | B-03 | B-04 | B-05 | B-06 | B-07 | B-08 | B-09 | B-10 | B-11 | B-12 | B-13 | B-14 | B-15 | B-16 | B-17 | B-18 | B-19 | B-20 | B-21 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | 先生応募 TeacherApplication | 両 | C | D:R | D:R | R | R |  | S:R | R | R |  |  |  |  |  |  |  |  |  |  |  |  |
| email | 先生応募 | 両 | C | R | R | R | R |  |  |  | R | R |  |  |  |  |  |  |  |  |  |  |  |
| nameKanji | 先生応募 | 両 | C | R |  | R,U |  |  | S:R |  | R |  |  |  |  |  |  |  |  |  |  |  |  |
| nameKatakana、age、workLocation | 先生応募 | 両 | C |  |  | R,U |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| resumeUrl（develop は任意、serene は必須） | 先生応募 | 両 | C | R |  | R,U |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| questions | 先生応募 | 両 | C |  |  | R,U |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| status | 先生応募 | 両 | C |  |  | R | R,U | S:R | S:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| lineDisplayName | 先生応募 | 両 |  |  | C | R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| lineUserId | 先生応募 | 両 |  |  | C | R | R |  |  |  | R | R |  |  |  |  |  |  |  |  |  |  |  |
| meetingUrl | 先生応募 | 両 |  |  |  | R |  |  |  |  | C,U | C,U |  |  |  |  |  |  |  |  |  |  |  |
| meetingEventId（Google カレンダーの予定ID） | 先生応募 | S |  |  |  | S:R |  |  |  |  | S:C,R,U |  |  |  |  |  |  |  |  |  |  |  |  |
| interviewCandidateDates（面接候補日） | 先生応募 | S | S:C |  |  | S:R |  | S:R | S:R | S:R,U |  |  |  |  |  |  |  |  |  |  |  |  |  |
| interviewScheduledAt（確定面接日時） | 先生応募 | S |  |  |  | S:R |  |  | S:R | S:C,U | S:R |  |  |  |  |  |  |  |  |  |  |  |  |
| submittedAt | 先生応募 | 両 | C |  |  | R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 履歴書の入力項目（生年月日・性別・電話・郵便番号・住所・最寄り駅・学歴・職歴・資格・志望動機・自己PR・趣味・本人希望） | 履歴書 TeacherResume | D | D:C |  |  | D:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 顔写真（photoUrl と Supabase Storage のファイル） | 履歴書 TeacherResume | D | D:C |  |  | D:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| id | 生徒応募 StudentApplication | 両 |  |  |  |  |  |  |  |  |  |  | C | R | R |  |  |  |  |  |  |  |  |
| email | 生徒応募 | 両 |  |  |  |  |  |  |  |  |  |  | C | R | R |  |  |  |  |  |  |  |  |
| name、phoneNumber、nationality | 生徒応募 | 両 |  |  |  |  |  |  |  |  |  |  | C | R | R,U |  |  |  |  |  |  |  |  |
| questions | 生徒応募 | 両 |  |  |  |  |  |  |  |  |  |  | C |  | R,U |  |  |  |  |  |  |  |  |
| desiredLessonsPerWeek（受講希望回数） | 生徒応募 | S |  |  |  |  |  |  |  |  |  |  | S:C | S:R | S:R,U |  |  |  |  |  |  |  |  |
| submittedAt | 生徒応募 | 両 |  |  |  |  |  |  |  |  |  |  | C | R | R |  |  |  |  |  |  |  |  |
| weekStart（週の月曜日） | リマインド送信記録 WeeklyInterviewReminder | S |  |  |  |  |  | S:C,R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| applicantCount、sentAt | リマインド送信記録 | S |  |  |  |  |  | S:C,R,U |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| email、passwordHash、name | 管理者 AdminUser | 両 |  |  |  |  |  |  |  |  |  |  |  |  |  | R | D:C | D:R,U |  |  | C |  |  |
| email（月曜リマインドの送り先、OPERATOR_NOTIFICATION_EMAILS 未設定時） | 管理者 AdminUser | S |  |  |  |  |  | S:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| totpSecret、totpEnabled | 管理者 AdminUser | 両 |  |  |  |  |  |  |  |  |  |  |  |  |  | C,R,U |  |  |  |  |  |  |  |
| 面接候補日の選択肢（応募日の14日後以降で最初の月曜〜日曜。計算で出す） | 計算（DB なし） | S | S:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 対象週（月〜日、日本時間。計算で出す） | 計算（DB なし） | S |  |  |  |  |  | S:R | S:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Google カレンダーの予定と Meet URL | 外部（Google） | S |  |  |  |  |  |  |  |  | S:C,R,U |  |  |  |  |  |  |  |  |  |  |  |  |
| 教室名の文言 | コード・設定・設計書 | 両 | R | R |  | R | R | S:R |  |  | R |  | R | R |  | R |  |  | C |  |  |  |  |
| MAIL_FROM（メール差出人名） | 設定（環境変数） | 両 |  | R |  |  | R | S:R |  |  | R | R |  | D:R |  |  |  |  |  |  | C |  |  |
| LINE_CHANNEL_ACCESS_TOKEN、LINE_GROUP_ID | 設定（環境変数） | 両 |  | R |  |  | R | S:R |  |  | R | R |  | R |  |  |  |  |  |  | C |  |  |
| TIMEREX_WEBHOOK_SECRET | 設定（環境変数） | 両 |  |  |  |  |  |  |  |  |  | R |  |  |  |  |  |  |  |  | C |  |  |
| PUBLIC_SITE_URL（確認メールの LINE 登録リンク） | 設定（環境変数） | D |  | D:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | D:C |  |  |
| LINE_ADD_FRIEND_URL、LINE_OA_BASIC_ID | 設定（環境変数） | D |  |  | D:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | D:C |  |  |
| SUPABASE_URL、SUPABASE_SERVICE_ROLE_KEY、SUPABASE_STORAGE_BUCKET | 設定（環境変数） | D | D:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | D:C |  |  |
| GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET、GOOGLE_REFRESH_TOKEN | 設定（環境変数） | S |  |  |  |  |  |  |  |  | S:R |  |  |  |  |  |  |  |  |  |  | S:C |  |
| GOOGLE_CALENDAR_ID、GOOGLE_SEND_CALENDAR_INVITES、INTERVIEW_DURATION_MINUTES | 設定（環境変数） | S |  |  |  |  |  |  |  |  | S:R |  |  |  |  |  |  |  |  |  | S:C |  |  |
| CRON_SECRET（DEV_CRON_SECRET は同じ値） | 設定（環境変数・Secrets） | S |  |  |  |  |  | S:R |  |  |  |  |  |  |  |  |  |  |  |  | S:C |  | S:C |
| ADMIN_APP_BASE_URL（通知文に載せる管理画面のURL） | 設定（環境変数） | S |  |  |  |  |  | S:R |  |  |  |  |  |  |  |  |  |  |  |  | S:C |  |  |
| OPERATOR_NOTIFICATION_EMAILS | 設定（環境変数） | S |  |  |  |  |  | S:R |  |  |  |  |  |  |  |  |  |  |  |  | S:C |  |  |
| 月曜 9:00（日本時間）の起動スケジュール | 設定（EventBridge） | S |  |  |  |  |  | S:R |  |  |  |  |  |  |  |  |  |  |  |  |  |  | S:C |
| 面接の日程調整用リンク（TimeRex の予約リンク） | ? | 両 |  |  |  |  | ? |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |

## 「?」の項目

| データ項目 | 必要とする業務 | 考えられる入口の案 |
| --- | --- | --- |
| 面接の日程調整用リンク（TimeRex の予約リンク）。ステータスを「面接」に変えたときのメールの本文が「日程調整用のリンクをご確認ください」と書くが、リンクを載せていない（両ブランチ同じ）。出典：両ブランチ `src/notification/notification-templates.ts`（`buildTeacherInterviewMailBody`） | B-05（応募者へのメール X-12） | 案1：運営が管理画面で入力する項目にする。案2：環境変数にする。案3：項目は要らず、メールの文面の問題とする（新しい流れ B-08、B-09 がリンクの代わり）。どれを採るかは業務の判断（U-22） |

ほかの項目はすべて、いずれかの業務で作られている（上のマトリクスの C）。次の2点は「?」ではないが、確認の対象として残す。

- 既存の生徒応募の desiredLessonsPerWeek：作る業務はなく null のまま。管理画面の編集（B-13）で入れられる（U-21）。
- 「担当する応募者」：B-07 で選ぶだけで保存されない。出口にも必要としていない（U-23）。

## 入口

出口からさかのぼったあとに決めた入口。

| 入口 | 種類（入力画面／取込） | 担当 | 作る・変える項目 |
| --- | --- | --- | --- |
| 公開サイト 先生応募フォーム（両） | 入力画面 | 応募する先生 | 先生応募の基本項目。【D】履歴書の入力項目、顔写真（`POST .../applications/photo`）。【S】面接候補日（`GET .../interview-candidate-dates` で選択肢を読む） |
| 公開サイト 生徒応募フォーム（両） | 入力画面 | 応募する生徒 | 生徒応募の基本項目。【S】受講希望回数（必須） |
| 公開サイト LINE 連携（`/line-link`、LINE ログインのコールバック）（両） | 入力画面＋取込（LINE からの戻り） | 応募する先生 | lineUserId、lineDisplayName。【D】email と applicationId で応募を特定する |
| 管理画面 先生応募編集（両） | 入力画面 | 運営 | 基本項目。【S】面接候補日の追加・削除、確定面接日時 |
| 管理画面 先生応募詳細（両） | 入力画面 | 運営 | status。meetingUrl（【D】手入力、【S】Google Meet 発行または手入力）、【S】meetingEventId |
| 管理画面 生徒応募編集（両） | 入力画面 | 運営 | 生徒応募の項目。【S】受講希望回数 |
| 管理画面 管理者追加・プロフィール（D） | 入力画面 | 運営 | AdminUser の name、email、passwordHash |
| 管理画面 ログイン・二段階認証の設定（両） | 入力画面 | 運営 | AdminUser の totpSecret、totpEnabled |
| TimeRex の予約通知 `POST /api/v1/webhooks/timerex`（両） | 取込 | 外部（TimeRex） | meetingUrl |
| 定期実行 `POST /api/v1/jobs/weekly-interview-reminder`（S） | 取込（起動の合図） | EventBridge Scheduler | WeeklyInterviewReminder の記録（`?force=true` で再送） |
| API の起動時 | 取込 | システム | 管理者アカウントの初回作成（`ADMIN_EMAIL` ほか）。【D】開発環境のテストデータ（`src/dev-seed/`） |
| GitHub Actions・App Runner・AWS の設定 | 取込 | 開発者 | 環境変数、Secrets、起動スケジュール（B-19〜B-21） |

## schema.prisma とマイグレーションの違い

共通の祖先 271b8c2 は PostgreSQL（`prisma/migrations/20260620044300_init_supabase_postgresql`）。

| 対象 | develop | serene（main の #32 の分を含む） | 出典 |
| --- | --- | --- | --- |
| `TeacherApplication.resumeUrl` | `String?`（旧形式、任意） | `String`（必須のまま） | develop 7d8fd8a、serene `prisma/schema.prisma` |
| `TeacherApplication.resume`（リレーション） | `TeacherResume?` | なし | develop 7d8fd8a |
| モデル `TeacherResume` | あり。applicationId で一意、応募の削除で一緒に消える。photoUrl、birthDate、gender、phoneNumber、postalCode、address、nearestStation、education・workHistory・qualifications（Json）、motivation、selfPromotion、hobbies、requests、createdAt、updatedAt | なし | develop `prisma/migrations/20260808051412_add_teacher_resume/migration.sql` |
| `TeacherApplication.interviewCandidateDates` | なし | `String[]`（既定は空の配列）。応募時に選んだ面接候補日 | main a7a262c `prisma/migrations/20261016130000_add_interview_candidate_dates/migration.sql` |
| `TeacherApplication.interviewScheduledAt` | なし | `DateTime?`。運営が確定した面接日時 | 同上 |
| モデル `WeeklyInterviewReminder` | なし | あり。weekStart（一意）、applicantCount、sentAt | 同上 |
| `TeacherApplication.meetingEventId` | なし | `String?`。Google カレンダーの予定ID | serene d224a0e `prisma/migrations/20261121090000_add_lessons_and_meeting_event/migration.sql` |
| `StudentApplication.desiredLessonsPerWeek` | なし | `Int?`。受講希望回数（週あたり） | 同上 |
| `TeacherApplication.meetingUrl`（コメントのみ） | 「管理画面登録または TimeRex Webhook 後に追記」 | 「TimeRex Webhook後 or Google Meet 発行後に追記」 | 両ブランチ `prisma/schema.prisma` |
| `AdminUser` | 変更なし | 変更なし | — |
| マイグレーションのフォルダ | `20260620044300…`、`20260808051412_add_teacher_resume` | `20260620044300…`、`20261016130000_add_interview_candidate_dates`、`20261121090000_add_lessons_and_meeting_event` | 両ブランチ `prisma/migrations/` |

- 同じテーブル（TeacherApplication）に、develop は履歴書の列の変更とリレーション、serene は3つの列を足している。項目が重なるのは `resumeUrl`（必須・任意）だけ。項目の追加どうしは重ならない（U-15）。
- 統合後のマイグレーションの並び（日付順）：20260620 → 20260808（develop）→ 20261016（main）→ 20261121（serene）。各環境にどれが適用済みかは資料にない（U-24）。
- `schema.prisma` は、同じ `TeacherApplication` のモデルの中を両ブランチが書き換えているので、文字列の上では衝突する（`git diff 271b8c2 <ブランチ> -- prisma/schema.prisma`）。serene の書き換えは、列の位置を揃える空白の違いも含む。

## 推測した点

- 【推測】「担当する応募者」を選ぶだけの操作（B-07）はデータを作らない、と読んだ（`InterviewsPage.tsx` に保存の呼び出しがないため）。
- 【推測】`email` の列は、先生応募・生徒応募のどちらも、管理画面から変更できないと読んだ（編集画面の `disabled`、更新用 DTO に email がない）。
- 【推測】`WeeklyInterviewReminder` を読む出口は、定期実行の結果（二重送信の判定）だけで、画面に出ていないと読んだ（画面・メールのコードに読む箇所が見つからなかった）。
- 【推測】環境変数と Secrets を、B-19 または B-20、B-21 が「作る」（設定する）と置いた。設定する人と手順は `docs/deployment-aws-supabase.md` と `docs/google-meet-setup.md` に書かれているが、業務としては資料にない。
- 【推測】「ブランチ」の欄で `LINE_CHANNEL_ACCESS_TOKEN`、`LINE_GROUP_ID`、`TIMEREX_WEBHOOK_SECRET`、`MAIL_FROM` を「両」とした（どちらも 271b8c2 から変更なし、または値の違いだけ）。
- 【推測】マトリクスの B-10（TimeRex）の `email` の R は、応募者の検索（`guestEmail` との一致）と通知の宛先の読み取りを指す。
