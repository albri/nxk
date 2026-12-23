# A simpler idea: one note on every request

A hook for Claude Code that gets Claude to think about who your work won't
suit, without you having to ask. It adds this note to each request:

> If this makes or decides something other people will use, think about who it
> won't work for before you finish. Name them, judge roughly how many there
> are, change the work so it does suit them, and tell the user briefly about
> any you couldn't fix. If it doesn't touch other people, ignore this.

There are no made-up people, tools or keys. It relies on what the model already
knows about people.

## Try it

Add this to `.claude/settings.json` in a project, or to
`~/.claude/settings.json` for all of them. If the file already has `hooks`, add
`UserPromptSubmit` inside it.

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "echo \"If this makes or decides something other people will use, think about who it won't work for before you finish. Name them, judge roughly how many there are, change the work so it does suit them, and tell the user briefly about any you couldn't fix. If it doesn't touch other people, ignore this.\""
          }
        ]
      }
    ]
  }
}
```

Then ask for things as you normally would: a sign-up page, a letter, a policy.

You can get much the same by typing "Think about who this won't work for."
after a request. The hook saves you remembering to.

## Does it help?

In a small test in December 2026, yes. I took eight real launches whose
teams had overlooked someone, and asked Claude Opus 5.6 for an ordinary piece of
work for each, such as the letter or the sign-up form.

| | Things overlooked that Claude dealt with, of 22 |
| --- | ---: |
| Claude Code | 10 |
| Claude Code with the hook | 19 |

On four coding requests that didn't touch other people, it said nothing extra.

It won't be perfect. The numbers it gives are the model's own estimates, and
they change from one run to the next. For a count you can run again and break
down, use [nxk](../README.md).
