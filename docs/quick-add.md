# Quick add

Type a task the way you would say it. Quiet Tasks picks out the date, the time and the rest, and shows you what it understood before you save.

## Try it

```app
part: quick-add
text: "Send slides tomorrow 3pm important #work"
```

This makes a task called "Send slides", planned for tomorrow at 15:00, important and tagged `#work`. The order doesn't matter, and the words only count as whole words.

> **It took a word you wanted to keep?** Click its part of the preview. The words then stay in the title. Click again to turn it back on.
>
> ```app
> part: quick-add
> keep: [due]
> text: "Write the weekend newsletter"
> ```

## Dates

| You type | You get |
| --- | --- |
| `today`, `tomorrow`, `tmr` | That day |
| `day after tomorrow`, `in 3 days` | Two or three days from today. Other numbers of days are not recognized. |
| `friday`, `this friday` | The coming Friday, today included |
| `coming friday` | The next Friday after today |
| `next friday` | Friday of next week. Weeks start on Monday. |
| `weekend` | The coming Saturday, today included |
| `next weekend` | Saturday of next week |
| `end of month`, `eom` | The last day of the month |
| `12/9`, `2026-12-09` | December 9 |

```app
part: quick-add
text: "Call Anna tomorrow"
examples:
  - "Water the plants in 3 days"
  - "Book the train next friday"
  - "Clean the windows next weekend"
  - "Pay the rent end of month"
```

## Deadlines

Put `due`, `by` or `deadline` in front of a date: `due friday`, `by friday`, `deadline 12/11`. See [Dates and deadlines](dates-and-deadlines.md) for the difference.

```app
part: quick-add
text: "Submit the tax form due friday"
examples:
  - "Send the offer tomorrow by friday"
  - "Order the cake deadline 12/11"
```

## Times

`15:30`, `3pm` and `9:30am` set the time of day.

```app
part: quick-add
text: "Team meeting 9:30am"
examples:
  - "Call the bank tomorrow 3pm"
  - "Pick up Mia 15:30"
```

## Repeats

| You type | You get |
| --- | --- |
| `daily`, `every day` | Every day |
| `weekdays`, `every weekday` | Monday to Friday |
| `weekly`, `monthly`, `yearly` | Every week, month or year |
| `every monday` | Every week, on Monday |
| `every 2 weeks`, `every 3 days` | At that interval |

```app
part: quick-add
text: "Take out the trash every monday"
examples:
  - "Water the plants every 3 days"
  - "Send the newsletter weekdays 9am"
  - "Review the goals monthly"
```

## Priority and tags

| You type | You get |
| --- | --- |
| `important` | Important |
| `urgent` | Urgent |
| `!!`, `important and urgent` | Both |
| `#work`, `#work/review` | A tag, or a tag inside another one |

```app
part: quick-add
text: "Insure the bike important #home"
examples:
  - "Fix the login page urgent #work/app"
  - "Call the landlord !!"
```

## Estimates, people and links

| You type | You get |
| --- | --- |
| `est 2h`, `takes 30 min` | Estimated time |
| `waiting for Alice` | A person the task waits for |
| `blocked by [[Plan slides]]` | A task that has to be done first, by its title |
| `link: [[Note]]` | A link to a note or web page |

Other links stay in the title as they are, dates in them included: `Read [[Plan 12/9 review]] tomorrow` is planned for tomorrow.

```app
part: quick-add
text: "Write the report est 2h"
examples:
  - "Review the poster waiting for Alice"
  - "Send the slides blocked by [[Plan slides]]"
  - "Plan the talk link: [[Ideas]]"
  - "Read [[Plan 12/9 review]] tomorrow"
```

## Other languages

Turn languages on or off under **Settings → Quiet Tasks → General → Quick add languages**. English and Chinese are on at first. Tags, times such as `15:30` and dates such as `12/9` work in every language.

| Topic | English | German | Chinese |
| --- | --- | --- | --- |
| **Date** | `tomorrow` | `morgen` | `明天` |
| **Weekday** | `next friday` | `nächsten freitag` | `下周五` |
| **Time** | `3pm` | `15 uhr` | `下午3点` |
| **Repeat** | `every 2 weeks` | `alle 2 wochen` | `每2周` |
| **Priority** | `important` | `wichtig` | `重要` |

```app
part: quick-add
languages: [en, de, zh]
text: "Call Anna next friday 3pm important"
examples:
  - "Anna anrufen nächsten freitag 15 uhr wichtig"
  - "下周五下午3点给安娜打电话 重要"
```

## Editing a title

The same words work when you double-click a title to edit it. Tags count anywhere, everything else only in the text you add at the end.

```app
part: quick-add
title: Prepare the friday meeting
text: "Prepare the friday meeting monday 10am #work"
examples:
  - "Prepare the #work friday meeting"
  - "Prepare the friday meeting"
```
