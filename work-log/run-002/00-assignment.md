# 課題（run-002）

窓口からの開始の指示（2026-12-09）を書き写したもの。

- 開発リポジトリ：moka-neko/nests-webapp-001
- 作業ブランチ：nests-webapp-001/run-002（develop から作成）
- run の大きさ：通常の run（窓口の理由：対象のブランチが Google Calendar/Meet の連携、EventBridge、prisma/schema.prisma の変更を含み、条件1・2に当たる）

## 経緯（窓口の言葉。参考）

- run-001（表示名「塾」→「友達先生日本語会話教室」）は完了し、PR #33 で develop にマージ済み（e2ebd1e）。work-log/run-001/ を参照。
- 未マージのブランチ claude/serene-hopper-w8cv8g（2026-11-21、7コミット。Google Meet の発行、面接日程のメール通知・単一URL化、受講希望回数、月曜リマインドの EventBridge、教室名表記。docs/google-meet-setup.md あり）が、別の文言で同じ表示名も変えている。PR はない。
- 窓口が git merge-tree で見たところ、develop との共通の祖先は 271b8c2、develop 側は47コミット先に進んでおり（PR #19 の Meet URL 登録、#32 の面接候補日と月曜の LINE リマインドなど）、26ファイルでぶつかる。

窓口は人間に「このブランチは今後 develop に入れる予定ですか？ 入れるなら、ぶつかった箇所は今回決めた文言を残す、という前提でよいですか？」と聞いた。

## 人間の回答（そのまま）

「すみません、claude/serene-hopper-w8cv8g優先です。なのでマージした後で今回の対応内容が必要なら反映してください。必要なければ今回の内容は無しにしていいです」

（窓口からの補足・人間の回答ではない：「今回の対応内容」は run-001 の表示名の変更のこと。develop 側にしかない機能（#32 など）と serene-hopper 側の機能が重なるところをどう残すかは、人間はまだ決めていない。業務の判断が要るところは、質問として報告してください。）

## マネージャーが確かめた事実（2026-12-09）

- serene-hopper は `origin/main`（47e31bb）の上の3コミット（d224a0e、4ea8d15、811b319）。
- PR #32（a7a262c、面接候補日と月曜の LINE リマインド）は **main と serene-hopper にあり、develop にはない**（窓口の経緯の「develop 側の #32」は、実際は serene-hopper 側）。PR #12 は develop に #13（575fa0b）として別に入っている。
- develop にしかないもの：#13・#15〜#31（Meet URL の手入力登録 #19、LINE 導線、生徒の確認メール #26、管理者の追加・変更 #27〜#30 など）と run-001。
- `git merge-tree` で develop と serene-hopper をマージすると、26ファイルでぶつかる。
