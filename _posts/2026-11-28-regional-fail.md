---
date: 2026-11-28
layout: post
title: Regional Fail
subtitle: 🚇 Traffic? LOL. Delays? LMAO.
description: SEPTA jokes about traffic. I'm not joking when it comes to commuting. I built Regional Fail to track delays, missing trains, and expose the gap between timetable and reality.
image: https://res.cloudinary.com/dtf8hxbjn/image/upload/v1795892423/regional-fail/a_zm0hhh.png
optimized_image: https://res.cloudinary.com/dtf8hxbjn/image/upload/t_w380/v1795892423/regional-fail/a_zm0hhh.png
category: blog
tags:
  - blog
author: Michael
paginate: true
---

I built a [website](https://regional-fail.github.io/) that keeps the score on SEPTA's regional rail.

SEPTA put up billboards on 95 aimed at drivers stuck on the highway. The message: "Traffic? lol."

![SEPTA Billboard](https://res.cloudinary.com/dtf8hxbjn/image/upload/v1796150608/regional-fail/IMG_0007_nxzbru.jpg)

It's a flagrantly ignorant and unaware line. Sure, the Schuylkill at 5:15pm on a weekday is a parking lot, but regional rail is no better.

I commuted using Regional Rail. I know what it's like to stand on a platform watching the departure time change from "On Time" to "5 min late" to "12 min late" to nothing at all. The train just isn't there anymore. No honest announcement. No genuine apology.

So when SEPTA tells drivers "Traffic? lol," my honest reaction was: you have traffic too, you just call it something else.

## So I Built Regional Fail

Regional Fail is a live dashboard of SEPTA Regional Rail. The tagline wrote itself: Traffic? LOL. Delays? LMAO.

It does three things.

- A live map of the whole day. Every train, where it is, and how late. Late trains get bigger and wear their delay on their sleeve (+12, +21). Finished trips stay on the map as faded trails, so you can replay the entire day.
- Ghost trains. A ghost train is a train that's on the schedule but never shows up. They get a little 👻 at the station they were supposed to leave from. Some are ghosts because SEPTA itself canceled them. Others just never appear.
- Report cards. Every line gets a grade, split into inbound (into Center City) and outbound (out to the suburbs). There are two awards: Most Reliably Unreliable and Actually Does Its Job. I wanted both. A site that only dunks on SEPTA is a rant. A site that also says "this line is fine" is keeping score.

Pick a line, pick a direction, and the map zooms in and tells you how your commute is actually going. Not how the timetable says it's going.

## How It Works

SEPTA publishes its own live train data. Where every train is, how many minutes late it is, which trips are canceled. It also publishes the official timetable. Both are free and public.

Regional Fail does something very boring with them: it compares the two. Once a minute, every minute, all day.

- A small program on Cloudflare checks SEPTA's feeds every 60 seconds.
- It matches each train it sees against the timetable.
- Scheduled but never seen? Ghost. SEPTA marked it canceled? Confirmed ghost.
- Once a night, the finished day gets archived to GitHub. Permanently.

It costs me nothing to run. Free hosting, free data, zero servers on my end.

The first version did not go smoothly, for the record. I originally had GitHub actions check SEPTA every 5 minutes. Over the first week it actually ran about three times a day. I was building a tool to call out an unreliable schedule on top of an unreliable schedule. Ironic. So I moved it to Cloudflare, where it now runs every minute like it's supposed to.

Then I found trains on the map teleporting 70 km across Pennsylvania in under two minutes. Turns out SEPTA's GPS feed occasionally parks a train at a fixed spot near their rail yard in Frazer while it's actually up by Trenton. The map was dutifully drawing a line between the two, about 4,000 km/h. That's fixed too. Even the trains that work don't always know where they are.

## Keeping It Honest

- On time means SEPTA's own definition: 5 minutes late or less at the last stop.
- If I wasn't watching, it doesn't count. When my own checks have a gap, those trains are marked "unknown" — never held against SEPTA.
- Every delay counts against SEPTA. Amtrak signal problem? A tree on the wire? SEPTA sold the ticket. If they want the blame assigned elsewhere, they can publish their delay causes.

I went into this site assuming the problem was simple: money coming in, and someone at the top quietly making it disappear. Then I pulled the federal transit data comparing SEPTA to seven peer commuter railroads.

That's not what it says. SEPTA Regional Rail is the cheapest of the eight to run, about $14 per trip. It also has the oldest fleet: an average railcar age of 36 years, with two-thirds of them over 30. And SEPTA as a whole gets the least money per rider for new trains and infrastructure, about $3 per trip versus $7.47 for Boston.

It's not a bloated railroad. It's a starved one that doesn't spend what it has very well.

## Week One

Even with my logger half asleep that first week, SEPTA itself confirmed at least 102 canceled runs in six days (a train that crosses Center City counts once per line). Black Friday alone had 74, with Paoli/Thorndale shut down by a tree in the overhead wire and West Trenton by signal problems. Weather, mostly. Fair enough.

But the reasons SEPTA gave in its own alerts that week also included "crew issues," "equipment availability," and "mechanical issues." And two West Trenton trains, #6338 and #6383, were canceled two weekdays in a row. Repeat offenders.

## What's Next

Give it a few weeks and the report cards fill in with actual grades. After that:

- SEPTA's Excuses: a running tally of the reasons SEPTA gives in its own alerts.
- Repeat Ghosts: the trains that keep not showing up, day after day.

If you ride Regional Rail, go look up your line at [regional-fail.github.io](https://regional-fail.github.io/). Check your train. Check it again tomorrow.

SEPTA's billboard isn't funny.

What would be funny is if the trains would actually arrive and be on time.
