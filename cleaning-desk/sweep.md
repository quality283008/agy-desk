# 定期棚卸しの指示書

常駐ルール（.agents/rules/cleaning-manager.md）に従い、study_app の棚卸しを1回実行してください。

手順：

1. 本体クローンで `git fetch origin` を実行する
2. `git worktree list` で全 worktree を把握する（本体クローン自体は対象外）
3. 各 worktree について削除条件2つを確認し、満たすものだけ `git worktree remove` する
4. `C:\Users\claude-dev\study_app-*` フォルダのうち `git worktree list` に載っていない残骸フォルダを確認し、中身が空のものだけ削除する。ファイルが残っているものは候補として報告する
5. 本体クローンの `.ai-workspace` で30日以上前のファイルを確認し、条件に合うものをアーカイブフォルダへ移動する（cycle-log.md は除く）
6. 常駐ルールの報告形式で報告する
