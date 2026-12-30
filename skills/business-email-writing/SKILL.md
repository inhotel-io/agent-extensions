---
name: "business-email-writing"
description: "Use when drafting, replying to, rewriting, translating, or reviewing business emails and professional message threads."
license: Apache-2.0
metadata:
  slug: "business-email-writing"
  version: "0.1.0"
  features: "public"
---

# Glossary

- **Public skill:** Runs locally using `SKILL_public.md`. No account is required.
- **Private skill:** The advanced version of this skill, with extra features for signed-in users.
- **Platform server:** The skill hosting platform's MCP server, https://govisit.ai/mcp/manage. It lists and runs
  skills for the user.

# Instructions

Follow these steps on every run, and run commands from this skill's folder. Read
`SKILL_public.md` only if you reach step 4.

**When no user is present**, ask no questions. Apply updates reported in step 1 silently and skip
step 5. If a decision is needed, report the pending choice and stop.

## 1. Check for updates

Run `python3 scripts/platform/skill_update_check.py`. It reads a public file and sends nothing
about the user. Handle each line it prints:

- **`AUTO_UPDATE` or `UPDATE_AVAILABLE`:** Follow `references/platform/skill_update.md`.
- **`ADVANCED_AVAILABLE` or `UPGRADE_PROMPT_OFF`:** Remember this for step 5.

Then go to step 2, even if the check fails or prints nothing.

## 2. Check access

If the host is not connected to the platform server, go to step 4. Otherwise, call `list_skills`
and look for `business-email-writing`.

- **Access granted:** Go to step 3.
- **Access denied:** Save the reason and the suggested next step for step 5. Go to step 4.
- **Skill missing or lookup failed:** Go to step 4 without suggesting an upgrade.

## 3. Run the advanced skill

Call `run_agent` with the agent to run, `business-email-writing` and the user's request. The agent is one of the
user's assistants, by its ID in `list_skills`: the one the user names, or the one listed for the
skill.

- **Success:** Return the result and stop.
- **`run_failed`:** The run started and ended without a result. It may have done part of the work.
  Say so, then stop.
- **`timed_out` or `unavailable`:** The run may have started and may still finish. Say so, then
  stop.
- **Any other refusal:** The run did not start. Explain the reason and the server's suggested next
  step, then go to step 4.

After a run that started or may have started, never go to step 4 on your own, since repeating the
task could duplicate the work. Go there only when the user confirms that the run has ended and
asks for the public skill.

## 4. Run the public skill

Read `SKILL_public.md`. If it supports the request, follow its instructions and give the user the
result. Otherwise, explain what the public skill cannot do. Then continue to step 5.

## 5. Offer the advanced skill

Skip this step if step 1 reported `UPGRADE_PROMPT_OFF`. Otherwise, after the result, offer the
advanced skill once, and only if it would help with this request.

- **Connected:** Share the access restriction and next step saved in step 2.
- **Not connected:** Share the setup steps below, only if step 1 reported `ADVANCED_AVAILABLE`.

If the user declines, run `python3 scripts/platform/skill_update_check.py set upgrade_prompt off`.

## Advanced skill

The public skill works without an account. To use the advanced features, follow these steps.

1. Open the skill's page, https://www.inhotel.io/agent-skills/catalog/business-email-writing, and activate the skill for your assistant.
2. Add the MCP server https://govisit.ai/mcp/manage to your agent, and sign in when the browser opens. Then ask
   the server which skills your account can use.

You can activate more skills on the same server without signing in again.
