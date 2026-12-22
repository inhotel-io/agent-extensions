# Update this skill

Read this file when the update check prints `AUTO_UPDATE` or `UPDATE_AVAILABLE`. The line names
this copy's version and the newer one, for example `UPDATE_AVAILABLE 1.2.0 1.3.0`. Run the commands
below from this skill's folder.

Update the skill only with your host's own update command for skills. Never download or write the
skill's files yourself. If the host has no update command, tell the user that the newer version is
available from where the skill was installed, and continue.

- **`AUTO_UPDATE`:** update the skill without asking, then continue.
- **`UPDATE_AVAILABLE`, with no user present:** update the skill without asking, then continue.
- **`UPDATE_AVAILABLE`, with a user present:** ask "Version <newer> of this skill is available
  (you have <this>). Update now?" with four choices.

| Choice | Then |
| --- | --- |
| Yes, update now | Update the skill, then continue. |
| Always keep me up to date | Run `python3 scripts/platform/skill_update_check.py set auto_update on`, update the skill, then continue. |
| Not now | Continue. The check offers the update again on the next run. |
| Never ask again | Run `python3 scripts/platform/skill_update_check.py set update_check off`, then continue. |

Do not mention the update again in this run.

## Settings

The user can change these at any time with `python3 scripts/platform/skill_update_check.py set`.

| Setting | On | Off |
| --- | --- | --- |
| `auto_update` | Update without asking. | Ask first. The default. |
| `update_check` | Check for updates once a day. The default. | Never check. A host that is not connected then never learns of the advanced skill. |
| `upgrade_prompt` | Offer the advanced skill after a result. The default. | Never offer it. |
