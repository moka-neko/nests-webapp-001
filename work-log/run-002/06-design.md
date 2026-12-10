# 設計案（run-002：claude/serene-hopper-w8cv8g を develop に統合する）

承認：人間（窓口経由）2026-12-09「承認します、」。D-1〜D-5・H-01〜H-03 は「全ておすすめでお願いします」（D-4 は開発リーダーのおすすめ＝10 の B-01〜B-03 を採る）

- 基準：`05-spec.md`（SPEC-001〜017、人間が 2026-12-09 に確定）。回答は `04-questions.md`。
- 「serene」は `origin/claude/serene-hopper-w8cv8g`（811b319）、「develop」は e2ebd1e、「試しのマージ」は a78ba81（`03-prototype-notes.md`、ブランチ `proto/run-002-merge`。捨てる）。
- この設計で**新しい列・表・技術は足さない**（理由は「テーブル設計の判断理由」）。

---

## 0. 承認で決めてほしいこと（まとめ）

| # | 決めること | おすすめ | 詳しく |
| --- | --- | --- | --- |
| D-1 | 面接 URL の登録の API を1つにするか、2つ残すか | 2つ残す（画面の欄は1つ。どちらの案内を送るかはサーバーが確定面接日時を見て決める） | 「3. API と画面」 |
| D-2 | 面接候補日を、今の「1つの列に日付を並べて持つ形」のままにするか | そのまま（serene のとおり） | 「テーブル設計の判断理由」 |
| D-3 | 受講希望回数の「1〜7」を DB でも守るか | 今回は入れない（API で守る） | 同上 |
| D-4 | 技術の資料（docs/framework）、アーキテクチャテスト、CI をこの run でどこまで作るか | 3つとも小さく作る | 「6. 技術の資料・アーキテクチャテスト・CI」 |
| D-5 | 改行コードをそろえる仕組み（`.gitattributes`）を入れるか | 今回は入れない | 「1. 進め方」 |
| H-01〜H-03 | 人間に確認すること（既存のテストの変更2件、月曜リマインドの記録） | 末尾の「人間に確認すること」 | |

---

## 1. 進め方（段取り）

### 1-1. コミットの順番

| 順 | 担当 | いつ | 内容 | 仕様ID |
| --- | --- | --- | --- | --- |
| C1 | implementer | 承認のあと、手順7の前 | **マージのコミット**。作業ブランチ `nests-webapp-001/run-002` の上で `git merge --no-ff origin/claude/serene-hopper-w8cv8g`（`-X` の指定なし）。ぶつかったところを下の方針で解いてコミットする。試しのマージ（a78ba81）は使わずにやり直す | SPEC-001、002 |
| C2 | implementer | C1 のすぐあと | 承認済みの既存テストの変更：`src/mail/mail.service.from.spec.ts` の期待値（SPEC-015）。下の「5. 既存のテストの扱い」 | SPEC-015 |
| C3 | implementer | C2 のあと、手順7の前 | `docs/framework/`、アーキテクチャテスト、CI（D-4 の承認の範囲） | （workflow.md） |
| C4 | test-writer | 手順7 | この run の新しいテスト（追記だけ）。マネージャーがコミットを 07 に記録 | SPEC-003〜012 |
| C5〜 | implementer | 手順8 | SPEC ごとの変更（下の「3」）。SPEC-010 の既存テストの変更（H-01 が承認されたら）もここ | SPEC-003〜017 |

- C1 だけの時点では、`mail.service.from.spec.ts` の2件が失敗する（試しのマージと同じ。03「失敗したテスト」）。C2 で直す。push はマネージャーが C3 までそろえてから行う（CI が C3 で unit テストも回すため）。
- 作業ツリーのブランチは切り替えない。C1 は work-log のコミットを含む今のブランチの上に作る（work-log は serene とぶつからない）。

### 1-2. C1 での衝突の解き方の方針

1. **同じ行を両側が変えたところは serene を残す**（SPEC-001、人間の回答「serene 優先」）。
2. **develop にしかない機能は残す**（SPEC-001 の列挙：#16、#17、#19、#20〜#25、#26、#27〜#30、#31、ECR）。両側が別々の項目を足したところは、両方を残す（足し合わせる）。
3. **#19 の Meet URL の手入力の欄と API も、C1 では両方残す**（試しのマージと同じ）。1つの欄にまとめるのは C5 以降の SPEC-003 の変更として行う。理由：マージのコミットを「機械的な足し合わせ」に限ると、レビューで serene・develop のどちらの中身が残ったかを追いやすい。
4. 型を通すための最小の直し（03 の P-10：面接日程調整の一覧に履歴書を含める、P-11：`issueMeeting` の戻り値に取得済みの履歴書を使う）は C1 に含める（ビルドが通らないとマージのコミットを確かめられないため）。
5. ファイルごとの解き方は `03-prototype-notes.md` の「ぶつかったファイルと解き方」の表（#1〜#25）のとおり。
6. **確かめ**：C1 のあと `git diff a78ba81 HEAD -- . ':(exclude)work-log'` が空であること（試しのマージと同じ結果になる）。差が出たら、どちらが方針に合うかを 08 に書く。a78ba81 は同じリポジトリの worktree にあるので参照できる。
7. **改行コード**：ぶつかったファイルは、1つのファイルの中で CRLF と LF を混ぜない。どちらにするかは試しのマージと同じ（残った行の多い方。P-14）。ぶつからなかったファイルは git の結果のまま。C5 以降で触るファイルは、そのファイルの今の改行コードを保つ。

### 1-3. 改行コードをそろえる仕組み（D-5）

| 案 | 内容 | 良い点 | 気になる点 |
| --- | --- | --- | --- |
| A（おすすめ） | 今回は入れない | この run の差分が小さいまま | 次に別のブランチをマージするときも同じ種類の衝突が起きうる |
| B | `.gitattributes` を足し、全ファイルを1つの改行コードにそろえるコミットを足す | 以後の衝突が減る | 約160ファイルが「全行変更」になり、ほかに開いているブランチとすべてぶつかる。今回の目的（統合）と関係が薄い |

---

## 使う技術

開発リポジトリに `docs/framework/` がないため書く。**技術は変えない**（既存のまま。serene が足した Google Calendar API と AWS EventBridge は serene のコードのまま入れ、今回は実際に呼ばない：05「未確定のまま進める点」）。

| 項目 | 案 | 理由 |
| --- | --- | --- |
| 言語・フレームワーク | API：TypeScript 5.9、NestJS 11（11.1.24）。管理画面：Vite 8（8.0.16）＋React 19（19.2.7）＋react-router-dom 7（7.17.0）＋TanStack Query 5。公開サイト：Next.js 16.2.9 | 既存のまま（package.json、package-lock の入っている版） |
| DB | PostgreSQL（検証：Supabase、CI：postgres:16 のサービス）。Prisma 7.8.0（`@prisma/adapter-pg`）。手元の確認は PGlite 0.4.1 | 既存のまま |
| テストの道具 | API の unit：Jest 30＋ts-jest 29（`src/**/*.spec.ts`、`npm test`）。API の e2e：`test/*.e2e-spec.ts`（`npm run test:e2e`、PostgreSQL が要る）。画面：テストの道具なし（ビルドと目視で確かめる） | 既存のまま。画面のテストの道具は今回入れない（作りすぎない。原則3） |
| アーキテクチャテスト | Jest の unit テストの1ファイル（import の文を読んで確かめる。新しい道具は入れない） | D-4。ESLint の `no-restricted-imports` も候補だが、lint は CI で回っておらず、今の lint は既存の指摘で失敗する（03「npx eslint」）ため、`npm test` で必ず動く Jest にする |
| CI | GitHub Actions（今の `.github/workflows/ci.yml` を直す） | 既存のまま |

---

## テーブル定義

統合後の `prisma/schema.prisma` は、両側の列・表の足し合わせ（試しのマージ a78ba81 と同じ）。**C1 のあとに新しい列・表・マイグレーションは足さない。**
表は、この run で変わるもの（develop から見て）だけ書く。`AdminUser` は変更なし。

### TeacherApplication（先生の応募）

| カラム | 型 | 必須 | 説明 | どちら由来 |
| --- | --- | --- | --- | --- |
| id | TEXT（uuid） | ○ | サロゲートキー | 既存 |
| email | TEXT | ○ | | 既存 |
| nameKanji / nameKatakana | TEXT | ○ | | 既存 |
| age | INTEGER | ○ | | 既存 |
| workLocation | TEXT | ○ | | 既存 |
| resumeUrl | TEXT | － | 履歴書 URL。**任意**（SPEC-007）。develop の `20260808051412_add_teacher_resume` で NOT NULL を外したまま | develop |
| questions | TEXT | － | | 既存 |
| status | TeacherApplicationStatus | ○ | 既定 PENDING | 既存 |
| lineDisplayName / lineUserId | TEXT | － | LINE 連携で入る | 既存 |
| meetingUrl | TEXT | － | 面接 URL。手入力・TimeRex・Google Meet の発行のどれかで入る | 既存 |
| meetingEventId | TEXT | － | Google カレンダーの予定 ID（Meet を発行したとき） | serene |
| interviewCandidateDates | TEXT[] | ○ | 応募時に選んだ面接候補日（`YYYY-MM-DD`）。既定は空の配列 | serene |
| interviewScheduledAt | TIMESTAMP(3) | － | 運営が確定した面接日時 | serene |
| submittedAt / updatedAt | TIMESTAMP(3) | ○ | | 既存 |

- 主キー：id
- 業務キー（一意制約）：なし（変更なし。同じメールアドレスの複数応募を受け付けるため：develop の LINE 導線 #20〜#25）
- 外部キー：なし（参照される側）

### TeacherResume（先生の履歴書。develop #17）

| カラム | 型 | 必須 | 説明 |
| --- | --- | --- | --- |
| id | TEXT（uuid） | ○ | サロゲートキー |
| applicationId | TEXT | ○ | TeacherApplication.id |
| photoUrl, birthDate, gender, phoneNumber, postalCode, address, nearestStation, motivation, selfPromotion, hobbies, requests | TEXT | － | フォームの入力内容 |
| education, workHistory, qualifications | JSONB | － | 年月と内容の並び |
| createdAt / updatedAt | TIMESTAMP(3) | ○ | |

- 主キー：id
- 業務キー（一意制約）：applicationId（1つの応募に履歴書は1つ）
- 外部キー：applicationId → TeacherApplication.id（削除は連動）

### WeeklyInterviewReminder（月曜リマインドの送信記録。serene）

| カラム | 型 | 必須 | 説明 |
| --- | --- | --- | --- |
| id | TEXT（uuid） | ○ | サロゲートキー |
| weekStart | TEXT | ○ | 対象週の月曜（`YYYY-MM-DD`、日本時間） |
| applicantCount | INTEGER | ○ | 送ったときの対象の人数 |
| sentAt | TIMESTAMP(3) | ○ | 送った日時（`force` で再送すると上書き） |

- 主キー：id
- 業務キー（一意制約）：weekStart（同じ週に二重に送らないため）
- 外部キー：なし

### StudentApplication（生徒の応募）

| カラム | 型 | 必須 | 説明 | どちら由来 |
| --- | --- | --- | --- | --- |
| （既存の列） | | | id、email、name、phoneNumber、nationality、questions、submittedAt、updatedAt | 既存 |
| desiredLessonsPerWeek | INTEGER | － | 受講希望回数（週あたり）。DB は任意（今までの応募は空のまま。SPEC-009）。応募の API では必須・1〜7 | serene |

- 主キー：id
- 業務キー（一意制約）：なし（変更なし）
- 外部キー：なし

### マイグレーションの並び

| 順 | フォルダ | 中身 | どちら由来 |
| --- | --- | --- | --- |
| 1 | `20260620044300_init_supabase_postgresql` | 初期 | 共通 |
| 2 | `20260808051412_add_teacher_resume` | resumeUrl の任意化、TeacherResume | develop |
| 3 | `20261016130000_add_interview_candidate_dates` | 面接候補日・確定面接日時、WeeklyInterviewReminder | serene（main #32） |
| 4 | `20261121090000_add_lessons_and_meeting_event` | 受講希望回数、meetingEventId | serene |

- 名前（日付）は付け替えない。同じ列・表を作るものはない（03「マイグレーション」）。
- **DB の当て方**：人間の回答（Q-011）「検証の DB にはデータがなく、一から作り直してよい」により、検証の DB は**作り直して、空の DB に 1〜4 を名前の順に当てる**。CI も毎回空の DB に当てる。こうすると、チームの記事 `prisma-7.8-migrate-order.md`（確かさ：未確認）の「古い名前のマイグレーションをあとから当てる」動きに頼らずに済む。手元の開発用 DB で develop 側だけ当たっているものも、作り直すことをすすめる（`docs/framework/` に書く）。
- 確かめ：C1 のあと、空の DB（CI と同じ postgres:16、または PGlite）に `npx prisma migrate deploy` を当て、`npx prisma migrate diff`（DB とスキーマの比較）で差がないこと。

---

## テーブル設計の判断理由

`docs/principles/table-design.md` に沿って書く。この run では**新しい列・表を足さない**。テーブルの形はすべて develop と serene がすでに作ったもので、SPEC-001・002（両側の機能を残す）に必要なものだけを足し合わせる。

- **正規化を崩した点、コピーして持つ項目**：
  - **面接候補日（interviewCandidateDates）を1つの列に配列で持つ**（serene）。正規化するなら、別表「面接候補日（応募ID、日付、一意制約は応募ID＋日付）」にする形。判断（D-2）：
    | 案 | 良い点 | 気になる点 |
    | --- | --- | --- |
    | A（おすすめ）：今のまま配列 | serene のコードとテストをそのまま使える（SPEC-002「serene のとおり」）。候補日は応募と一緒にしか読み書きせず、1つの応募に最大7日（1週間） | 日付の型ではなく文字列。DB の制約で形を守れない（API の `interview-calendar.ts` で確かめている） |
    | B：別表にする | 正規化どおり。日付の型にでき、外部キーで守れる | マイグレーションとテーブルの追加、serene の検索（`hasSome`）・保存・テストの書き換え（既存テストの変更の承認が要る）。今の使い方では得が少ない |
  - コピーして持つ項目：なし。
- **履歴の型と、その目的**：
  - WeeklyInterviewReminder は「同じ週に二重に送らない」ための送信記録（出来事の記録）。週ごとに1行で、`force` の再送では `sentAt` を上書きする（再送の履歴は残らない）。目的は二重送信の防止だけなので、変更履歴は持たない（serene のとおり）。
  - 面接 URL・確定面接日時の変更の履歴は持たない（今と同じ。資料に「過去の状態を知る必要」がない）。
- **サロゲートキーの有無と理由**：すべての表で uuid のサロゲートキー（既存の形）。業務キーがある表は一意制約を付けている（TeacherResume.applicationId、WeeklyInterviewReminder.weekStart、AdminUser.email）。
- **DB の制約で守るもの（原則7）**：
  - 受講希望回数の「1〜7」（D-3）：
    | 案 | 良い点 | 気になる点 |
    | --- | --- | --- |
    | A（おすすめ）：今回は入れない。API（応募：必須・1〜7、管理画面の更新：任意・1〜7）で守る | マイグレーションを足さない。書く経路は API の2つと開発用データ（値なし）だけ | DB に直接書けば範囲外も入る |
    | B：CHECK 制約（空か 1〜7）を手書きのマイグレーションで足す | 一番強く守れる | Prisma のスキーマには書けず、手書きの SQL が要る。今回の目的（統合）の外 |

---

## データの持ち主

| データ項目 | 変更してよいドメイン（フォルダ） |
| --- | --- |
| TeacherApplication の応募の項目、status、interviewCandidateDates、interviewScheduledAt、meetingUrl（手入力・発行）、meetingEventId | `src/teachers/` |
| TeacherApplication.meetingUrl（TimeRex の予約通知） | `src/webhooks/`（既存のまま） |
| TeacherApplication.lineUserId・lineDisplayName | `src/auth/`（既存のまま） |
| TeacherResume | `src/teachers/` |
| WeeklyInterviewReminder | `src/jobs/` |
| StudentApplication | `src/students/` |
| AdminUser | `src/admin/` |
| 開発用データ（すべての表に作成） | `src/dev-seed/`（開発環境の起動時だけ。既存のまま） |

`src/jobs/` は TeacherApplication・AdminUser を**読むだけ**（`src/teachers/weekly-interviews.ts` の共通の検索を使う）。この run で持ち主は変えない。

---

## 3. API と画面（SPEC ごとの変更）

C1（マージ）の時点の動きからの変更だけを書く。書いていない API・画面は C1 のまま（serene 優先＋develop の機能）。

### 3-1. 面接 URL の登録（SPEC-003〜005）と D-1

**API を1つにするか2つ残すか（D-1）**

| 案 | 内容 | 良い点 | 気になる点 |
| --- | --- | --- | --- |
| A（おすすめ）：2つ残す。案内はサーバーが決める | `PATCH …/:id/meeting-url`（URL の手入力）と `POST …/:id/meeting`（Google Meet の発行）を残す。手入力の `PATCH` は、確定面接日時が**あれば**「日時＋URL」の案内、**なければ**「URL だけ」の案内を送る（サーバーが判断）。画面の欄は1つで、手入力はいつも `PATCH`、発行のボタンは `POST` を呼ぶ | 既存のテストを変えずに済む。どちらの案内を送るかの決まりがサーバーにあり、unit テストで確かめられる | 「確定面接日時がある手入力」は `POST …/meeting` に `meetingUrl` を付けても同じことができる（serene の機能。画面からは使わなくなる） |
| B：1つにまとめる | `POST …/:id/meeting` に「確定面接日時がなく URL がある → URL だけの案内」を足し、`PATCH …/meeting-url` を消す | 入口が1つで分かりやすい | `PATCH` の既存のテスト3件（`teachers.service.spec.ts` の `updateMeetingUrl`）の削除に人間の承認が要る。外に出している API が1つ消える（原則3「外に公開する API の形は人間に確認」） |
| C：画面で分ける | サーバーは変えず、画面が確定面接日時を見て `POST`（日時あり）と `PATCH`（日時なし）を呼び分ける | サーバーの変更がない | 決まりが画面にだけあり、画面にはテストがない（原則1「テストしやすいか」）。`PATCH` を直接呼ぶと日時ありでも「URL だけ」になる |

**案 A の中身**

| 場面 | 呼ぶ API | 保存 | 応募者への案内 | 運営 LINE | 仕様ID |
| --- | --- | --- | --- | --- | --- |
| 確定面接日時あり・Google Meet を発行 | `POST …/:id/meeting`（本文 `{}`） | meetingUrl、meetingEventId | 【面接日程のご案内】（日時＋URL）のメール、LINE 連携済みなら LINE | 【面接URL発行】 | SPEC-004（C1 のまま） |
| 確定面接日時あり・URL を手入力 | `PATCH …/:id/meeting-url` | meetingUrl（meetingEventId は変えない） | 同上（日時＋URL） | 同上 | SPEC-004（**変更**） |
| 確定面接日時なし・URL を手入力 | `PATCH …/:id/meeting-url` | meetingUrl | 【面接URLのご案内】（URL だけ。develop のとおり）、LINE 連携済みなら LINE | 面接URL登録 | SPEC-005（C1 のまま） |
| 確定面接日時なし・Google Meet を発行 | （画面ではボタンを出さない）API を直接呼ぶと 400 | なし | なし | なし | SPEC-005（C1 のまま） |

- 案内の文面は両側の既存のもの（`notification-templates.ts` の `buildInterviewInvitationMailBody` ほか serene の3つ、develop の `buildTeacherMeetingUrlMailBody` ほか3つ）をそのまま使う。新しい文面は作らない。
- 「日時＋URL」の案内は、`issueMeeting` と `updateMeetingUrl` の両方から、`TeachersService` の今の private の `notifyMeeting` を呼ぶ（同じ業務ルール「確定した面接の案内」なので共通にする。原則4）。

**画面（管理画面 `apps/admin/src/pages/TeacherDetailPage.tsx`）**：「選考・連携情報」の下の2つの欄（develop「Google Meet URL の登録」、serene「面接URL（Google Meet）の発行と通知」）を、1つの欄「面接 URL の登録と通知」にする（SPEC-003）。

| 要素 | 確定面接日時あり | 確定面接日時なし |
| --- | --- | --- |
| 説明 | 「確定面接日時 ○○ で、応募者（メール・LINE）と運営グループ LINE に日時と URL を案内します」 | 「確定面接日時がないため、応募者には URL だけを案内します。Google Meet の発行には、編集画面で確定面接日時を保存してください（編集画面へのリンク）」 |
| 「Google Meet URL を発行して通知」ボタン（発行済みなら「再発行して通知」） | 出す。確認のダイアログのあと `POST …/meeting`（本文 `{}`） | 出さない |
| URL の入力欄＋「URL を登録して通知」（登録済みなら「URL を更新して通知」） | 出す。入力の確かめ（空、http/https、URL の形）は develop の今の画面のとおり。確認のダイアログのあと `PATCH …/meeting-url` | 同じ |
| 結果の表示 | 成功・失敗のメッセージを1か所に出す | 同じ |

- 状態（state）と mutation は、develop の `meetingUrl…` 一式（手入力）と serene の `meetingMutation`（発行。手入力の分は消す）を残し、serene の `manualMeetingUrl` は消す。
- 確認のダイアログの文は、確定面接日時の有無で「日時と URL を案内します」「URL を案内します」を出し分ける（画面の表示だけで、送る内容はサーバーが決める）。

### 3-2. 通知の失敗の扱い（SPEC-006）

develop の `runNotifications`（`Promise.allSettled` で全部を送ってから、失敗があれば最初の失敗を投げる）の形にそろえる。

| 場所 | 今（C1） | 変更 |
| --- | --- | --- |
| `TeachersService.notifyMeeting`（日時＋URL の案内。発行と手入力の両方で使う） | メール → 応募者 LINE → 運営 LINE を順に `await`。途中で失敗すると残りが送られない | メール、応募者 LINE（連携済みのとき）、運営 LINE を、同じクラスの private の `runNotifications` に渡して並べて送る。呼び出し元の `.catch(ログ)` は今のまま（失敗しても API は 200 を返す。develop の `notifyMeetingUrlRegistered` と同じ） |
| `JobsService.sendWeeklyInterviewReminder` | 運営 LINE → メールを順に `await`。LINE が失敗するとメールが送られず、送信記録も残らない | 運営 LINE とメールを `Promise.allSettled` で両方送る。そのあとの記録の扱いは H-02 の回答による（下） |

月曜リマインドの記録の扱い（**H-02 で人間に確認**。設計はおすすめの案1で書く）：

| 結果 | 案1（おすすめ） | 案2 |
| --- | --- | --- |
| 両方送れた | 記録して 200（今と同じ） | 同じ |
| 片方だけ送れた | **記録して 200**。失敗した方はログに残す。再送は `force=true` で手で行う | 記録せず、エラー（500）。EventBridge が再試行し（`infra/dev/weekly-interview-reminder.yml` は最大5回・1時間）、送れた方は再試行のたびにもう一度届く |
| 両方失敗 | 記録せずエラー（500）。EventBridge の再試行に任せる | 同じ |

- 理由：API destination は 5xx で再試行する（チームの記事 `aws-eventbridge-scheduler-api-destination.md` K-02）。案2 では、運営に同じリマインドが最大6回届きうる。どちらが困るか（重複か、取りこぼしか）は業務の判断のため、決めずに聞く。
- 案1 のとき、`runNotifications` は使わない（「1つでも送れたか」を見るため、`allSettled` の結果を直接見る）。`runNotifications` を共通のフォルダに切り出すことはしない（teachers と students の今の2つの private はそのまま。原則4「迷ったら共通化しない」）。

### 3-3. 先生の応募（SPEC-007・008）

| 場所 | 変更 | 仕様ID |
| --- | --- | --- |
| DB・API | 変更なし（C1 で resumeUrl は任意。`CreateTeacherApplicationDto.resumeUrl` は `@IsOptional() @IsUrl()`） | SPEC-007 |
| 公開サイト `apps/public/app/apply/teacher/page.tsx` | 履歴書の入力欄のあとに、任意の「履歴書 URL」の入力欄を足す（`type="url"`、空なら送らない。入っていれば http/https の URL か確かめる）。履歴書のフォームの必須の欄は今のまま必須（Q-013） | SPEC-007 |
| 同上 | 並びは「基本の項目 → 履歴書の入力 → 履歴書 URL → 面接候補日 → 送信」。C1 の並び（履歴書のあとに候補日）を保つ | SPEC-008 |
| 完了画面 `apps/public/app/apply/teacher/complete/page.tsx` | C1 のまま（メールアドレス、LINE 登録のボタン、面接候補日） | SPEC-008 |
| 管理画面の編集 `TeacherEditPage.tsx` | C1 のまま（「履歴書 URL（旧形式・任意）」の欄がある） | SPEC-007 |

### 3-4. 生徒の応募（SPEC-009・010）

| 場所 | 変更 | 仕様ID |
| --- | --- | --- |
| API `POST /api/v1/students/applications` | C1 のまま（`desiredLessonsPerWeek` は必須、整数 1〜7） | SPEC-009 |
| 管理画面 | C1 のまま（空なら「未入力」、編集で入れられる） | SPEC-009 |
| `StudentsService.notifyNewApplication` | 確認メールに受講希望回数を渡す：`sendStudentApplicationConfirmation(record.email, record.desiredLessonsPerWeek)` | SPEC-010 |
| `MailService.sendStudentApplicationConfirmation` | 引数に `desiredLessonsPerWeek` を足し、本文の組み立てに渡す | SPEC-010 |
| `buildStudentApplicationConfirmationBody` | 値があるとき、本文に `受講希望回数: 週N回` の行を足す（運営 LINE の serene の書き方 `buildOperatorStudentApplicationMessage` と同じ書き方。値がなければ行を出さない） | SPEC-010 |

### 3-5. 月曜リマインド（SPEC-011〜013）

| 場所 | 変更 | 仕様ID |
| --- | --- | --- |
| 送り先 | C1 のまま（`OPERATOR_NOTIFICATION_EMAILS` がなければ管理者全員） | SPEC-011 |
| 対象 | `JobsService` で、共通の検索（`findWeeklyInterviewApplications`）の結果から、**確定面接日時がある応募者を除く**。人数（`applicantCount`）も除いたあとの数。除いて0人なら送らない（今の「対象がいない週」と同じ） | SPEC-012 |
| 管理画面「面接日程調整」とその API（`GET …/weekly-interviews`） | **変えない**（確定済みの応募者も表示する。serene の画面には「確定面接日時」「面接 URL」の列があり、確定済みを見る作りのため。SPEC-012 は「リマインドの対象」だけを決めている） | SPEC-002、012 |
| 起動の仕組み | C1 のまま（`infra/dev/`、`deploy.yml` の `deploy-scheduler`）。本番の仕組みは作らない | SPEC-013 |

- 除く処理は共通の検索の中ではなく `JobsService` に書く。共通の検索に「リマインドのときだけ除く」引数を足さない（原則4「共通部分に呼び出し元ごとの分岐を入れない」）。

### 3-6. 文言（SPEC-014〜016）

| 場所 | 変更 | 誰が | 仕様ID |
| --- | --- | --- | --- |
| 管理画面の見出し、公開サイトのトップ、メールの差出人の既定、管理画面のタブ名、`.env.example`、`docs/deployment-aws-supabase.md` | C1 で serene の文言になる（03「教室名の表記」の表）。追加の変更なし。C1 のあとに `grep` で4か所が SPEC-014 の文言であることを確かめる | implementer（確かめ）、reviewer | SPEC-014 |
| `src/mail/mail.service.from.spec.ts` | 期待値を serene の差出人名に変える（下の「5」） | implementer（C2） | SPEC-015 |
| `docs/detailed-design.md` の `MAIL_FROM` の行（1141行目付近） | `友達先生日本語会話教室応募管理 <noreply@example.com>` → `友達先生日本語会話教室 <noreply@example.com>` | implementer | SPEC-016 |
| 「塾」のまま残すもの（二段階認証の名前、API 文書・設計書の題名） | 変えない（05 決定事項5） | | |

### 3-7. 文書（SPEC-017）

| 文書 | 直す節 | 内容 |
| --- | --- | --- |
| `docs/detailed-design.md` | 4章（DB）：TeacherApplication の表、StudentApplication の表、ER 図。新しく WeeklyInterviewReminder の表 | resumeUrl を任意に、serene の4列、受講希望回数、送信記録の表 |
| 同上 | 5章（API）：API #1（resumeUrl 任意、候補日）、API #3（受講希望回数・確認メールに載る）、面接 URL の登録（`PATCH …/meeting-url` の案内の出し分け、`POST …/meeting`）、`GET …/weekly-interviews`、`POST /api/v1/jobs/weekly-interview-reminder` | この 06 の「API 一覧」のとおり |
| 同上 | 環境変数の表 | `MAIL_FROM`（SPEC-016）。`CRON_SECRET`、`ADMIN_APP_BASE_URL`、`OPERATOR_NOTIFICATION_EMAILS`、`GOOGLE_*` を `.env.example` のとおり足す |
| `docs/screen-design.md` | 先生の詳細画面 | 面接 URL の登録の欄を1つに（3-1 の表） |
| 同上 | 面接日程調整の画面、生徒の一覧・編集、先生の応募フォーム | serene の画面の項目、受講希望回数、履歴書 URL の欄 |
| `AGENTS.md`、`docs/deployment-aws-supabase.md` | C1 のとおり、両側の節を並べる（消さない） | 追加の変更なし |

- SPEC-017 に挙がっていない節（例：develop の履歴書フォームの表 TeacherResume が設計書にないこと）は今回直さない（推測した点 R-07）。

---

## API一覧

この run で形や動きが変わる、または統合で develop に入る API。ほかは変更なし。パスの頭はすべて `/api/v1`。

| メソッド | パス | 入力 | 出力 | エラー時の応答 | 仕様ID |
| --- | --- | --- | --- | --- | --- |
| PATCH | `/teachers/applications/:id/meeting-url` | 本文 `{ meetingUrl: string }`（http/https の URL、2000文字まで） | 200 `TeacherApplicationResponseDto` | 400 入力の誤り、404 応募がない、401 未ログイン | SPEC-003、004、005、006 |
| POST | `/teachers/applications/:id/meeting` | 本文 `{ meetingUrl?: string, notify?: boolean }` | 200 `TeacherApplicationResponseDto` | 400 確定面接日時がない／Google 連携が未設定で URL もない／発行の失敗、404、401 | SPEC-004、006（形は C1 のまま） |
| POST | `/teachers/applications` | `CreateTeacherApplicationDto`（resumeUrl 任意、resume 任意、interviewCandidateDates 任意） | 201 `TeacherApplicationResponseDto` | 400、401（API キー） | SPEC-007、008（形は C1 のまま） |
| GET | `/teachers/applications/interview-candidate-dates` | なし | 200 `InterviewCandidateWindowDto` | なし | SPEC-002（serene のまま） |
| GET | `/teachers/applications/weekly-interviews?week=YYYY-MM-DD` | week 任意 | 200 `WeeklyInterviewsResponseDto` | 400 week の形、401 | SPEC-002（serene のまま。P-10 で履歴書を含む） |
| POST | `/students/applications` | `CreateStudentDto`（desiredLessonsPerWeek 必須 1〜7） | 201 `StudentApplicationResponseDto` | 400、401（API キー） | SPEC-009、010 |
| POST | `/jobs/weekly-interview-reminder?force=true` | ヘッダー `x-cron-secret` | 200 `WeeklyInterviewReminderResponseDto` | 401 シークレットの誤り、500 送信がすべて失敗（案1。案2 なら1つでも失敗） | SPEC-006、011、012 |

---

## 入口の応答の形と、関数の形

形が変わるものと、test-writer が新しいテストで使うものを書く。型は TypeScript の書き方。

| 種類 | 名前 | 引数 | 戻り値・応答の本文（項目名と型） | 誤りのときの形 | 仕様ID |
| --- | --- | --- | --- | --- | --- |
| 入口（API） | `PATCH /api/v1/teachers/applications/:id/meeting-url` | 本文 `{ meetingUrl: string }` | `TeacherApplicationResponseDto`（C1 と同じ。`meetingUrl: string \| null`、`interviewScheduledAt: Date \| null`、`resume: … \| null` ほか） | 400／404（Nest の標準の形 `{ statusCode, message, error }`） | SPEC-004、005 |
| 入口（API） | `POST /api/v1/jobs/weekly-interview-reminder` | クエリ `force?: 'true'` | `{ weekStart: string, weekEnd: string, notified: boolean, alreadySent: boolean, applicantCount: number, mailRecipientCount: number, scheduleUrl: string }`（C1 と同じ。applicantCount は確定済みを除いた数） | 401／500 | SPEC-006、012 |
| 入口のオーケストレーター | `TeachersService.updateMeetingUrl` | `(id: string, dto: UpdateTeacherMeetingUrlDto)` | `Promise<TeacherApplicationResponseDto>`。保存のあと、`interviewScheduledAt` があれば日時＋URL の案内（メール `sendTeacherInterviewInvitation(email, nameKanji, interviewScheduledAt, meetingUrl)`、LINE `pushMessage(lineUserId, 日時を含む文)`、運営 `pushMessageToGroup('【面接URL発行】…')`）、なければ URL だけの案内（`sendTeacherMeetingUrlNotification(email, meetingUrl)`、LINE、運営 `'面接URL登録'`）。通知の失敗はログに残し、戻り値は変わらない | `NotFoundException`（応募がない） | SPEC-004、005、006 |
| 入口のオーケストレーター | `TeachersService.issueMeeting` | `(id: string, dto: IssueMeetingDto)`（変更なし） | `Promise<TeacherApplicationResponseDto>`（変更なし）。通知は3つとも送ろうとし、1つの失敗でほかを止めない | `BadRequestException`、`NotFoundException`（変更なし） | SPEC-006 |
| 入口のオーケストレーター | `JobsService.sendWeeklyInterviewReminder` | `(options?: { force?: boolean; now?: Date })`（変更なし） | `Promise<WeeklyInterviewReminderResponseDto>`。対象は確定面接日時がない応募者だけ。LINE とメールは両方送ろうとする。案1：1つでも送れたら記録（`weeklyInterviewReminder.upsert`）して `notified: true` | 案1：両方失敗なら最初の失敗をそのまま投げる（記録しない） | SPEC-006、012 |
| 入口のオーケストレーター | `StudentsService.create` | `(dto: CreateStudentDto)`（変更なし） | 変更なし。確認メールを `sendStudentApplicationConfirmation(email, desiredLessonsPerWeek)` で送る | 変更なし | SPEC-010 |
| 下位（サービスのメソッド） | `MailService.sendStudentApplicationConfirmation` | `(email: string, desiredLessonsPerWeek?: number \| null)` | `Promise<void>` | 送信の失敗はそのまま投げる（今と同じ） | SPEC-010 |
| 計算 | `buildStudentApplicationConfirmationBody`（`src/notification/notification-templates.ts`） | `(email: string, desiredLessonsPerWeek?: number \| null)` | `string`。値があれば `受講希望回数: 週${n}回` の行を含む。なければ含まない（今の本文のまま） | なし | SPEC-010 |

- `desiredLessonsPerWeek` を「任意の引数」にするのは、値のない今までの応募と同じ書き方（`buildOperatorStudentApplicationMessage` が `desiredLessonsPerWeek?: number | null`）にそろえるため。

---

## クラスの配置

このプロジェクトは NestJS の「機能ごとのフォルダ（controller・service・dto）」の形で、計算の関数は機能のフォルダに置いている（例：`src/teachers/interview-calendar.ts`）。この run で新しいクラス・フォルダは作らない。

| 種類 | 名前 | 担当すること | 仕様ID |
| --- | --- | --- | --- |
| 入口のオーケストレーター | `TeachersService`（`src/teachers/teachers.service.ts`） | 面接 URL の登録・発行と案内の出し分け、通知の並列化 | SPEC-003〜006 |
| 入口のオーケストレーター | `JobsService`（`src/jobs/jobs.service.ts`） | 月曜リマインドの対象の絞り込み、通知の並列化、記録 | SPEC-006、011、012 |
| 入口のオーケストレーター | `StudentsService`（`src/students/students.service.ts`） | 確認メールに受講希望回数を渡す | SPEC-010 |
| 下位のオーケストレーター | `MailService`（`src/mail/mail.service.ts`） | 確認メールの送信 | SPEC-010 |
| 計算 | `notification-templates.ts` の `buildStudentApplicationConfirmationBody` | 確認メールの本文 | SPEC-010 |
| 計算 | `interview-calendar.ts`、`weekly-interviews.ts`（C1 のまま） | 候補日・週の計算、週の対象の検索 | SPEC-002 |
| 画面 | `TeacherDetailPage.tsx`、`apps/public/app/apply/teacher/page.tsx` | 面接 URL の欄を1つに、履歴書 URL の欄 | SPEC-003、007 |

- 案1 の「1つでも送れたか」の判断は `JobsService` の中の短い条件で、別の計算のクラスには切り出さない（分割のサイン（原則1）に当たらない。`JobsService` の unit テストでモックの失敗を使って確かめられる）。

---

## 4. テストの方針

既存の Jest の書き方（サービスの unit テストで `PrismaService`・`LineService`・`MailService`・`GoogleMeetService` をモックにする。`describe` は日本語の `it`）に合わせる。新しいテストは**既存のファイルへの追記**か新しいファイル（test-writer、手順7）。

| 仕様ID | どこで | 何を確かめるか | 担当 |
| --- | --- | --- | --- |
| SPEC-001 | 全体 | C1 のあとと終わりの前に、`npm test`（unit）、`npm run test:e2e`（PostgreSQL）、`npx tsc -p tsconfig.build.json --noEmit`、`npm run build:all` がすべて通る。develop にしかない機能（管理者の追加・変更、履歴書と写真、生徒の確認メール、LINE 導線、開発用データ）は既存のテスト（`test/app.e2e-spec.ts`、`test/teachers-resume.e2e-spec.ts`、`src/**/*.spec.ts`）で確かめる | runner |
| SPEC-002 | serene の既存テスト（`jobs.service.spec.ts`、`google-meet.service.spec.ts`、`interview-calendar.spec.ts`、`cron-secret.guard.spec.ts`、`update-teacher.dto.spec.ts`、`teachers.service.spec.ts` の serene 分） | C1 で入るテストが通る | runner |
| SPEC-003 | 画面（テストの道具なし） | implementer が `npm run build:admin` と、起動して詳細画面を開き、確定面接日時のある・ない応募で欄の出し方（3-1 の表）を確かめ、08 に書く | implementer |
| SPEC-004 | `src/teachers/teachers.service.spec.ts`（`describe('updateMeetingUrl')` に追記） | 確定面接日時がある応募で `updateMeetingUrl` を呼ぶと、`sendTeacherInterviewInvitation` が `(email, nameKanji, interviewScheduledAt, meetingUrl)` で呼ばれ、`sendTeacherMeetingUrlNotification` は呼ばれない。LINE 連携済みなら `pushMessage` に日時（例 `2026年10月21日(水) 14:00`）を含む文、運営に `【面接URL発行】` | test-writer |
| SPEC-005 | 同上 | 確定面接日時がない応募：URL だけの案内（既存の3件で確かめ済み）。`issueMeeting` は確定面接日時がないと `BadRequestException`（serene の既存テストで確かめ済み） | （既存） |
| SPEC-006 | `teachers.service.spec.ts`（`describe('issueMeeting')`・`updateMeetingUrl` に追記） | 日時＋URL の案内で、応募者 LINE の `pushMessage` が失敗しても、メールと運営 LINE は呼ばれる。メールが失敗しても LINE は呼ばれる。どちらの場合も API の戻り値は返る（例外にならない） | test-writer |
| SPEC-006 | `src/jobs/jobs.service.spec.ts` に追記 | 運営 LINE が失敗してもメールは送る。メールが失敗しても LINE は送る。H-02 の回答に合わせて：案1なら片方の失敗で `upsert` が呼ばれ `notified: true`、両方失敗なら例外で `upsert` は呼ばれない | test-writer |
| SPEC-007 | `src/teachers/dto/create-teacher.dto.spec.ts`（新規。serene の `update-teacher.dto.spec.ts` の書き方：`plainToInstance`＋`validate`） | resumeUrl がなくても誤りなし。URL の形でなければ誤り。`teachers.service.spec.ts` に追記：resumeUrl なしの応募で `create` の `data.resumeUrl` が入らない（undefined） | test-writer |
| SPEC-007・008 | 画面 | 公開サイトの応募フォームの並びと履歴書 URL の欄を、implementer が `npm run build:public` と起動して確かめ、08 に書く | implementer |
| SPEC-009 | `src/students/dto/create-student.dto.spec.ts`（新規） | desiredLessonsPerWeek がないと誤り、0・8・小数は誤り、1・7 は誤りなし | test-writer |
| SPEC-010 | `src/notification/notification-templates.spec.ts` に追記 | `buildStudentApplicationConfirmationBody('suzuki@example.com', 3)` が `受講希望回数: 週3回` を含む。値が `null` なら含まない | test-writer |
| SPEC-010 | `src/mail/mail.service.spec.ts` に追記 | `sendStudentApplicationConfirmation('suzuki@example.com', 3)` で、`sendMail` の本文が `受講希望回数: 週3回` を含む | test-writer |
| SPEC-010 | `src/students/students.service.spec.ts` | 確認メールが `('suzuki@example.com', <受講希望回数>)` で呼ばれる。**既存の2件の期待値の変更が要る（H-01）** | 下の「5」 |
| SPEC-011 | 既存の `jobs.service.spec.ts` | 設定なしで管理者全員、設定ありで設定の宛先（serene の既存テストで確かめ済み） | （既存） |
| SPEC-012 | `jobs.service.spec.ts` に追記 | 今週に候補日があり確定面接日時がある応募者は対象外（`applicantCount` に入らない）。全員が確定済みなら `notified: false` で LINE・メールとも送らない | test-writer |
| SPEC-012 | `teachers.service.spec.ts` に追記 | `findWeeklyInterviews` は確定済みの応募者も返す（画面は変えないことの確かめ） | test-writer |
| SPEC-013 | なし | コードの変更なし（デプロイの成功は終わりの条件に入れない：05） | |
| SPEC-014 | reviewer | 4か所の文言を `grep` で確かめる（画面にテストの道具がないため） | reviewer |
| SPEC-015 | `mail.service.from.spec.ts` | 期待値の変更後に通る | implementer（C2）、runner |
| SPEC-016・017 | reviewer | 文書の差分を読む | reviewer |

- モックの注意（試した結果、2026-12-09、jest 30.4）：`toHaveBeenCalledWith(a)` は、実際の呼び出しが `(a, undefined)` でも失敗する（引数の数が違うため）。SPEC-010 で既存テストの期待値の変更が要る理由（H-01）。
- ts-jest は型を確かめていない（`tsconfig.json` が `isolatedModules: true`。03 で、型の誤りがあっても jest が通った）。型は `npx tsc -p tsconfig.build.json --noEmit` で確かめる（テストのファイルは対象外）。

---

## 5. 既存のテストの扱い

### 期待値が変わるもの（人間の承認が要る）

| ファイル | 変わる行 | 理由 | 承認 | 誰がどう直すか |
| --- | --- | --- | --- | --- |
| `src/mail/mail.service.from.spec.ts` | 差出人の既定を確かめる2件の期待値「友達先生日本語会話教室応募管理 <…>」 | SPEC-014・015（serene の差出人名） | **済**（Q-006、05 決定事項3） | マネージャーが `work-log/approved-test-changes.txt` にパスを書き、`log.md` に Q-006 を記録 → implementer が C2 で、`it.each` の2件（35行目のテスト名「…差出人は「友達先生日本語会話教室応募管理 <MAIL_USER>」になる」と、45行目の期待値 `友達先生日本語会話教室応募管理 <${mailUser}>`）の「友達先生日本語会話教室応募管理 <」を「友達先生日本語会話教室 <」に変える（この2行だけ）。50行目の `MAIL_FROM` 設定時の1件は変えない → reviewer が差分がその行だけか確かめる |
| `src/students/students.service.spec.ts` | `create` の2件（「応募を作成し運営LINE通知と確認メールを送信する」「運営LINEが失敗しても確認メールは送信する」）の `sendStudentApplicationConfirmation` の `toHaveBeenCalledWith('suzuki@example.com')` | SPEC-010 で、確認メールに受講希望回数を渡すと引数が2つになる | **未（H-01）** | 承認されたら、マネージャーが approved-test-changes.txt に書く → implementer が C5 以降で、`mockStudent` に `desiredLessonsPerWeek: 2` を足し（追記）、2件の期待値を `('suzuki@example.com', 2)` に変える → reviewer が確かめる |
| `src/teachers/teachers.service.spec.ts` | 1行目の import（`NotFoundException` だけ → `BadRequestException, NotFoundException`） | C1 のマージで serene の変更が入る（serene 自身のテストの変更。チームが書き換えるのではない） | **未（H-03）** | ファイルの編集はしない（git のマージで入る）。承認されたら、チェックのスクリプトの「以前からあるテスト」の基準を `origin/develop` から **C1** に変える（下） |

### チェックのスクリプトの基準（`docs/principles/workflow.md`「既存のテストを守る仕組み」）

- 「以前からあるテスト」：`python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 <C1>`（H-03 が承認されたとき。C1 のマージで入る serene のテストの変更を基準に含めるため）。あわせて、C1 で develop から変わったテストの行が上の1行だけであることを `origin/develop` 基準でも一度実行して `log.md` に残す（試しのマージでは1行だけ：2026-12-09 に確かめた）。
- 「この run で書いたテスト」：07 に記録したコミット（C4）。

### 追記で済むもの

- `teachers.service.spec.ts`、`jobs.service.spec.ts`、`notification-templates.spec.ts`、`mail.service.spec.ts`：SPEC-004、006、007、010、012 の新しい `it` の追記（4 の表）。
- 新しいファイル：`create-teacher.dto.spec.ts`、`create-student.dto.spec.ts`、アーキテクチャテスト（6）。
- 既存の `updateMeetingUrl` の3件、`issueMeeting` の5件、`jobs.service.spec.ts` の4件は、この設計の変更（3-1、3-2、3-5）のあとも期待値を変えずに通る（モックの応募は確定面接日時が `null`／未設定のため、URL だけの案内の経路と、除かれない経路を通る）。

---

## 6. 技術の資料・アーキテクチャテスト・CI（D-4）

### 今の CI（`.github/workflows/`、2026-12-09 に確かめた）

| ファイル | いつ動く | 何をする | テストの CI か |
| --- | --- | --- | --- |
| `ci.yml` | develop・main への PR、main への push、手動 | `npm ci`、`prisma generate`、`migrate deploy`、`build:all`、**e2e だけ**（`npm run test:e2e`） | 一部。**unit テスト（`npm test`。試しのマージで25ファイル・147件）は、今の CI のどのワークフローにも入っていない**。作業ブランチへの push では動かない |
| `deploy.yml` | develop への push | verify（ci.yml と同じ。e2e だけ）→ 検証環境へのデプロイ（C1 で serene の `deploy-scheduler` が入る） | 一部（同上） |
| `ecr-push.yml` | 手動（`workflow_dispatch` だけ） | ECR への push | テストなし。**push のたびに「ワークフローのファイルの問題」で 0 秒で失敗している**（`gh run list`、run-002 の5回の push すべて）。SPEC-001 で残す develop の機能。直すのはこの run の範囲外（参考に書く） |

### 案

| 案 | 内容 | 良い点 | 気になる点 |
| --- | --- | --- | --- |
| A（おすすめ）：3つとも小さく作る | 下の3つ | workflow.md の「技術の資料がないとき」を満たす。unit テストが初めて CI で動く | C3 の作業が増える（半日程度の見込み） |
| B：CI だけ | `ci.yml` に unit テストと push を足す | 一番小さい | 技術の資料がないまま（run-001 の「困ったこと」が続く）。アーキテクチャテストなし |
| C：今回は作らない | 統合だけ | 範囲が一番狭い | 原則7「すべてのテストを push のたびに」を満たさない |

案 A の中身（C3、implementer。作りすぎないよう、今あるものの書き写しと最小の追加に限る）：

1. **`docs/framework/`（2ファイル）**
   - `docs/framework/nestjs-prisma.md`：フォルダの形（機能ごとの controller・service・dto、計算の関数の置き場所、`src/notification/` の文面、`src/common/`）、役割ごとの書き方（controller は受付だけ、service が流れを組む、計算は機能フォルダの関数）、エラー処理（入力：class-validator と ValidationPipe、業務：Nest の `BadRequestException`・`NotFoundException`、通知の失敗：ログに残して API は成功を返す）、DB（Prisma のスキーマとマイグレーションの名前の付け方、検証の DB は作り直してよい（Q-011）、手元は PGlite）、テスト（unit と e2e の置き場所と実行の仕方、**`npx prisma generate` を先に**（run-001 の困ったこと）、ts-jest は型を見ないので `tsc -p tsconfig.build.json --noEmit` も回す）、アーキテクチャテスト、セッション開始時の準備（`npm ci`、`npx prisma generate`）。技術そのものの事実は書かず、チームの記事を参照する。
   - `docs/framework/frontends.md`：管理画面（Vite＋React＋TanStack Query）と公開サイト（Next.js）の置き場所、ビルドの仕方、テストの道具がないので build と目視で確かめること。
2. **アーキテクチャテスト**：`src/architecture.spec.ts`（Jest。`src/` の `.ts` の import の文を読んで確かめる）。今のコードが満たしていて、機械で確かめられる `07-enforcement.md` のルールだけ：
   | ルール | 確かめ方 | 今のコード（試しのマージで確かめた） |
   | --- | --- | --- |
   | Controller は、データアクセスに直接依存しない | `*.controller.ts` が `prisma/`（PrismaService）・`@prisma/client` の値を import しない | 満たす |
   | 共通のフォルダは、個別機能のフォルダに依存しない | `src/common/` が `src/common/` の外の `src/` を import しない | 満たす |
   | フォルダ間に循環した依存がない | `src/` の直下のフォルダの間の import に輪がない | 満たす（jobs→teachers、teachers→google・storage など一方向） |
   - 「計算のフォルダは DB・外部 API・現在時刻に依存しない」は、計算のフォルダがない（機能のフォルダに混ざっている）ため今回は入れない。「データの持ち主」は持ち主の表（上）をレビューで確かめる（機械にしない）。
3. **CI**：`ci.yml` を直す。
   - `on.push` の `branches: [main]` を外し、すべてのブランチの push で動かす（PR の分は残す）。
   - `npx prisma generate` のあとに `npm test`（unit。アーキテクチャテストを含む）を足す。e2e は今のまま。
   - `deploy.yml` の verify は変えない（develop への push では `ci.yml` も動くため、unit テストも回る）。actions の版（checkout@v4・setup-node@v4）と Node 22 は変えない（2026-12-08 に ci.yml・deploy.yml は成功している）。

---

## 推測した点

| # | 内容 | 理由 |
| --- | --- | --- |
| R-01 | C1 で、#19 の手入力の欄と API を残し、1つの欄にまとめるのは C5 以降にした | マージのコミットを足し合わせに限ると、レビューしやすい（1-2 の3）。人間の決定ではない |
| R-02 | 「確定面接日時がある手入力」で、`meetingEventId`（Google の予定）は消さずに残す | serene の手入力（`POST …/meeting` に URL を指定）と同じ扱い。そのあと「再発行」すると Google の予定の URL で上書きされる（serene と同じ） |
| R-03 | `POST …/meeting` の `meetingUrl`（手入力）と `notify`（通知なし）は、画面から使わなくなるが API には残す | 消すと serene の既存テスト（「手動URLを指定した場合…」「notify=false なら…」）の変更が要る。05 で U-18 は「serene のとおり」 |
| R-04 | 管理画面「面接日程調整」とその API は、確定済みの応募者も表示したまま（SPEC-012 はリマインドの対象だけ） | serene の画面に「確定面接日時」「面接 URL」の列があり、確定済みを見る作り。05 の SPEC-012 は「リマインドの対象」と書いている |
| R-05 | 生徒の確認メールの受講希望回数の行は `受講希望回数: 週N回`（運営 LINE と同じ書き方） | SPEC-010 は「載せる」だけで書き方の指定がない。既存の serene の書き方にそろえた。文面は人間が直してよい |
| R-06 | 確定面接日時の有無で、確認のダイアログの文を出し分ける（画面の表示だけ） | SPEC-003〜005 から、運営が送る前にどちらの案内かを分かるようにした |
| R-07 | SPEC-017 で直すのは、05 に挙がった5つの機能と、それに関わる表・API・環境変数の節だけ。設計書にない develop の履歴書の表（TeacherResume）などは今回足さない | SPEC-017 の範囲の読み方 |
| R-08 | 履歴書 URL が入った応募の運営 LINE は「履歴書: <URL>」になる（develop の `buildOperatorTeacherApplicationMessage` のまま）。フォーム入力もあることは書かない | 05 に指定がない。今の develop の動き |
| R-09 | 月曜リマインドの記録の扱い（H-02）は、案1 で設計とテストの形を書いた | 聞いている途中のため。案2 になったら 3-2 と 4 の該当の行を直す（第2版） |

---

## 人間に確認すること

| # | 質問 | 選択肢（おすすめ） | 影響 |
| --- | --- | --- | --- |
| H-01 | 生徒の確認メールに受講希望回数を載せる（SPEC-010）と、既存のテスト `src/students/students.service.spec.ts` の2件で、「確認メールをメールアドレスだけで呼ぶ」という期待値が合わなくなります。この2件の期待値を「メールアドレスと受講希望回数で呼ぶ」に変えてよいですか？ | 1（おすすめ）：変えてよい（既存のテストの変更を承認）／2：変えない。その場合、確認メールに受講希望回数を載せられない（SPEC-010 を取り下げる） | 既存のテスト2件の期待値 |
| H-02 | 月曜リマインドで、運営 LINE とメールの片方だけ送れたとき、「今週は送った」と記録しますか？ | 1（おすすめ）：記録する。失敗した方はログに残し、必要なら手で再送（`force`）。同じリマインドは重ならない／2：記録しない。自動の再試行（最大5回）で送り直すが、送れた方にも同じリマインドが最大6回届く | 運営に届く回数、取りこぼし |
| H-03 | serene をマージすると、serene 自身が変えた既存のテスト（`src/teachers/teachers.service.spec.ts` の import の1行）が一緒に入ります。serene 優先（SPEC-001）の一部として承認し、テストの変更のチェックの基準をマージのコミットにしてよいですか？ | 1（おすすめ）：承認する／2：承認しない（serene のテストの1行を develop の形に戻し、別の行で import を足す） | チェックのスクリプトの基準 |

あわせて、承認で決めてほしいこと：D-1〜D-5（冒頭の表）。

## 調査が必要なこと

| # | 技術・版 | 知りたいこと | 使う場面 | 承認の判断に効くか |
| --- | --- | --- | --- | --- |
| T-01 | ts-jest 29.4（tsconfig の `isolatedModules: true`）、Jest 30.4 | `isolatedModules` のとき ts-jest が型を確かめない（変換だけ）というのは正しいか。型を確かめるおすすめのやり方 | `docs/framework/nestjs-prisma.md` のテストの節（4 の注意） | 効かない（承認のあと、C3 の前まででよい。試しのマージで「型の誤りがあっても jest が通る」ことは見えている） |
| T-02 | Prisma 7.8.0 と PGlite 0.4.1（`pglite-server`） | 手元の確認に PGlite 0.4.1 を使ってよいか（チームの記事は PGlite 0.6.1・Drizzle で、版と ORM が違う） | `docs/framework/nestjs-prisma.md` の DB の節 | 効かない（承認のあとでよい。CI は本物の postgres:16） |
| T-03 | NestJS 11.1、class-validator 0.15、Next.js 16.2、Vite 8.0・react-router-dom 7.17・TanStack Query 5 | 版ごとの事実はチームのナレッジストアにない。ただしこの run では**書き方を新しく決めない**（今のコードの書き方を `docs/framework/` に書き写すだけ） | `docs/framework/` | 効かない。今回は依頼しなくてよいと考える（新しい書き方を決める run で依頼する）。マネージャーの判断に任せる |

- Google Calendar API（Meet の発行）と AWS EventBridge：serene のコードのまま入れ、今回は呼ばない（05）。新しい調査は不要。検証環境を作り直すときに、チームの記事（`google-calendar-v3-meet.md` 未確認、`aws-eventbridge-scheduler-api-destination.md` K-01・K-05 未確認）を確かめ直す。
- Prisma のマイグレーションの順番（`prisma-7.8-migrate-order.md` 未確認）：検証の DB を作り直す（Q-011）ので、この run では頼らない。調査は不要。

## 参考（この run の範囲外。報告だけ）

- `ecr-push.yml` が push のたびに 0 秒で失敗している（ワークフローのファイルの問題。中身は手動の起動だけ）。develop の今の状態で、この run の変更とは関係ない。直すかは別の run で決める。
- `npx tsc --noEmit -p tsconfig.json` は、ルートの tsconfig が `apps/` を含むため大量の誤りが出る（両側とも同じ。03）。この run では `tsconfig.build.json` で確かめる。

---
## 第2版（承認で採用された提案の反映）

- 根拠：人間の回答（窓口経由、2026-12-09）。設計案「承認します、」、D-1〜D-5・H-01〜H-03「全ておすすめでお願いします」。D-4 は 10-balance-review.md の B-01〜B-03 を採る。
- 第1版から**変わるところだけ**を書く。書いていないところは第1版のまま（D-1 案 A、D-2 そのまま、D-3 DB の制約は足さない、D-5 `.gitattributes` は入れない）。

### 1-1. コミットの順番（C3 と C5 が変わる）

| 順 | 担当 | 内容（第2版） | 第1版からの変更 |
| --- | --- | --- | --- |
| C1 | implementer | マージのコミット（第1版 1-2 のとおり） | なし |
| C2 | implementer | `mail.service.from.spec.ts` の2行（第1版 5 のとおり） | なし |
| C3 | implementer | `docs/framework/nestjs-prisma.md`（1ファイル）と `.github/workflows/ci.yml` の直し（下の「6」） | **アーキテクチャテストを作らない**（B-01）。資料は2本→1本（B-02）。CI を動かすブランチを変更（B-03） |
| C4 | test-writer | この run の新しいテスト（追記だけ。下の「4」） | アーキテクチャテストを除く。B-09 の分を減らす |
| C5〜 | implementer | SPEC ごとの変更。`students.service.spec.ts` の2件の期待値の変更（H-01 承認済み）もここ | H-01 の「承認されたら」を外す |

### 3-1. 画面（B-09 の反映）

- 確認のダイアログの文は**出し分けない**（1種類：「応募者と運営に面接 URL を案内します。よろしいですか？」の趣旨。文面は implementer が既存の画面の文に合わせる）。どちらの案内になるかは欄の説明文（第1版 3-1 の表の「説明」の行）で分かるため。第1版の推測した点 R-06 は取り下げる。

### 3-2. 月曜リマインドの記録（H-02 確定）

- 第1版の案1で確定：運営 LINE とメールの片方だけ送れても「今週は送った」と記録する（`upsert`、`notified: true`）。失敗した方はログに残す。両方失敗したときは記録せず例外。第1版 3-2・4 の書き方のまま。R-09 は解消。

### 4. テストの方針（B-09 の扱い）

B-09 は**一部を採る**。基準は「仕様（SPEC）が決めた動きを確かめるテストは残す。変えていない動きや、フレームワークの機能そのものを確かめるテストは書かない」（B-09、原則3）。

| 第1版の行 | 第2版 | 理由 |
| --- | --- | --- |
| SPEC-012：`teachers.service.spec.ts` に「`findWeeklyInterviews` は確定済みも返す」 | **書かない** | この run で変えない動きの確かめ。SPEC-012 の変更（リマインドの対象から確定済みを除く）は `jobs.service.spec.ts` の追記で確かめる |
| SPEC-007：`create-teacher.dto.spec.ts`（新規）「resumeUrl なしで誤りなし／URL の形でなければ誤り」と、`teachers.service.spec.ts` の「resumeUrl なしで `data.resumeUrl` が入らない」 | **`create-teacher.dto.spec.ts` の「resumeUrl なしで誤りなし」の1件だけ**。ほかの2件は書かない | 「履歴書なしで応募できる」は SPEC-007 が決めた動きで、受け付けるかを決めるのは DTO なので1件は残す。URL の形の確かめは以前からの動き（`@IsUrl()` そのもの）、service の1件は値を素通しするだけ |
| SPEC-009：`create-student.dto.spec.ts`（新規）「なしは誤り、0・8・小数は誤り、1・7 は誤りなし」 | **残す** | 1〜7 は仕様が決めた独自の範囲で、D-3 で DB では守らないため、API（DTO）のこのテストが唯一の確かめ |
| 画面（SPEC-003）の確かめ | 確認のダイアログの出し分けを確かめる項目を外す | 上の 3-1 |

- そのほかの行（SPEC-004、006、010、012 の `jobs.service.spec.ts`）は第1版のまま。SPEC-006 の `jobs.service.spec.ts` は H-02 の案1で確定。

### 5. 既存のテストの扱い（3件とも承認済み）

| ファイル | 承認 | 誰がどう直すか（第2版） |
| --- | --- | --- |
| `src/mail/mail.service.from.spec.ts` | 済（Q-006） | 第1版のまま（C2） |
| `src/students/students.service.spec.ts` | **済（H-01、2026-12-09）** | 第1版のまま（C5 以降。`mockStudent` に `desiredLessonsPerWeek: 2` を追記し、2件の期待値を `('suzuki@example.com', 2)` に） |
| `src/teachers/teachers.service.spec.ts` | **済（H-03、2026-12-09）** | ファイルの編集はしない（C1 のマージで import の1行が入る） |

- 3ファイルとも `work-log/approved-test-changes.txt` に書かれている（マネージャー、2026-12-09）。
- **チェックのスクリプトの基準（第1版から変更）**：基準は `origin/develop` のまま（`python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 origin/develop`）。serene の1行は承認済みのファイルとして除かれるため、第1版の「基準を C1 に変える」「2回実行する」は行わない。
- 注意：承認はファイル単位で、スクリプトはこの3ファイルの中のほかの行の削除を見なくなる。reviewer は `git diff origin/develop -- <3ファイル>` の消えた行が、上で承認した行（mail 2行、students 2件の期待値、teachers の import 1行）だけであることを目で確かめる。
- 追記で済むもの：第1版の一覧から**アーキテクチャテストを外す**。新しいファイルは `create-teacher.dto.spec.ts`（1件）と `create-student.dto.spec.ts`。

### 使う技術（変わる行）

- 「アーキテクチャテスト」の行を**削除**（作らない。B-01）。依存の向きは reviewer がレビューで確かめる（第1版で、今のコードが3つのルールを満たすことは確かめ済み）。

### 6. 技術の資料・CI（D-4 確定：B-01〜B-03）

1. **アーキテクチャテスト**：作らない（B-01）。
2. **`docs/framework/nestjs-prisma.md`（1ファイル、1ページ程度）**：つまずいた点を中心に、今のコードの書き写しはしない（B-02）。書くこと：
   - セッション開始の準備：`npm ci` → `npx prisma generate`（先に generate しないと unit・型の確かめが失敗する。run-001）
   - テストの実行：unit は `npm test`（`src/**/*.spec.ts`）、e2e は `npm run test:e2e`（`test/*.e2e-spec.ts`、PostgreSQL が要る）
   - 型は `npx tsc -p tsconfig.build.json --noEmit` で確かめる（jest が通っても型の誤りが残ることがある：03 で確かめた事実）。ルートの `tsconfig.json` は `apps/` を含むので型の確かめに使わない
   - 検証の DB は作り直してよい（Q-011）
   - 画面（`apps/admin`、`apps/public`）はテストの道具がないので、`npm run build:admin`・`npm run build:public` と目視で確かめる
   - 書かないこと：ts-jest が型を見ない理由と、おすすめの型の確かめ方（**T-01 の回答が来てから**足す）。手元の PGlite の使い方（T-02 を依頼しないため）。各技術の版ごとの事実（T-03 を依頼しないため）
3. **CI（`.github/workflows/ci.yml`）**：
   - 動かすのは **PR（今の develop・main 向けのまま）と、develop・main への push**（`on.push.branches` を `[main]` → `[develop, main]`）。全ブランチの push にはしない（B-03）。手動の起動は残す。
   - `npx prisma generate` のあとに `npm test`（unit）を足す。e2e は今のまま。
   - `deploy.yml` は変えない（第1版のまま）。

### 調査が必要なこと（第2版）

| # | 扱い |
| --- | --- |
| T-01 | マネージャーが依頼済み。回答が来てから `docs/framework/nestjs-prisma.md` に足す（C3 で回答がなければ、上の「書かないこと」のまま進め、回答のあとに追記する） |
| T-02 | 依頼しない。資料に PGlite のことを書かない |
| T-03 | 依頼しない。資料に版ごとの事実を書かない |

### 推測した点（第2版）

- B-09 のうち、SPEC-007 の1件と SPEC-009 の DTO のテストを残したのは、私の判断（理由は上の 4 の表）。
- 確認のダイアログの文面の細部は implementer に任せる（業務の判断を含まない表示の文のため）。

### 人間に聞くこと（第2版）

なし。
