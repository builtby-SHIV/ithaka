export const GOALS = ["join_startup", "role", "referral", "freelance", "follow_up"] as const;
export type Goal = (typeof GOALS)[number];

export const GOAL_LABELS: Record<Goal, string> = {
  join_startup: "Join their team (internship, full time or early hire)",
  role: "Apply for a specific role",
  referral: "Ask for a referral",
  freelance: "Offer freelance work",
  follow_up: "Follow up on an earlier email",
};

export const GOALS_NEEDING_ROLE: Goal[] = ["role", "referral"];

const JOIN_STARTUP = `Subject: Interested in building with [Company]
Hi [Name],
I came across [Company] and found your work on [specific product, feature, or problem] interesting.
I'm a full stack developer with experience building [relevant project/product] using [relevant technologies]. I've also worked on [relevant client project, internship, or result], and I believe my experience could be useful to what you're building.
I'd love to explore whether I could contribute to your team. Are you currently open to bringing on developers?
Portfolio: [link]
GitHub: [link]
Thanks,
[Your Name]
Why it works: it connects the sender's experience to the company's work and gives the founder something concrete to evaluate.`;

const JOIN_STARTUP_CASUAL = `Hey Kevin - heard about Your Company from a friend. I'm emailing because I saw you just raised a seed round and I'd like to help you build the product. Two things that may be relevant:
• I worked at That Company, where I helped to build Successful Feature (big driver of ARR).
• I built Personal Project, which currently has 100,000 active users.
Can share more about other work, but feel like these two are perhaps the most relevant.
I think I could help you build out [Product] quickly and would like to learn more.
Worth a chat?`;

const JOIN_STARTUP_SPECIFIC = `Subject: product engineer at posthog
Hey,
I've used PostHog on my side project for about a year, mostly feature flags and session replay. I got tired of checking flag changes by hand, so I wrote a 40 line script that posts them to Slack.
Day job: I'm one of four engineers at a seed stage fintech. Last quarter I rebuilt our onboarding, design to backend to tracking (in PostHog, obviously), and activation went from 31% to 48%.
I'd love to do that kind of work on your product engineering team. Could we grab 15 minutes next week?
Jake
Why it works: the subject is just role + company, the sender actually uses the product, the numbers are real, and it ends with one easy ask.`;

const ROLE = `Subject: [Role] at [Company] | [Relevant Skill or Project]
Hi [Name],
I came across the [Role] opportunity at [Company] and wanted to reach out directly.
I'm a [your role] with hands on experience in [two relevant skills]. I've worked on [relevant project or previous experience], where I [specific contribution or result].
Here's my work for context: [portfolio/GitHub link].
Are you still considering candidates for this position? I'd love to be considered.
Thanks,
[Your Name]
Why it works: it gets straight to the point. The reader knows which role, why the sender is relevant, and where to see their work.`;

const REFERRAL = `Subject: Quick question about [Role] at [Company]
Hi [Name],
I came across the [Role] opening at [Company] and noticed that you work there.
My experience includes [relevant skills or experience], particularly [skill that matches the role]. I've also worked on [relevant project or achievement].
Here's my portfolio for context: [link].
If you think my profile could be a fit, would you be comfortable referring me?
Thanks for your time!
[Your Name]
Why it works: it gives the reader enough to judge the profile instead of asking for a referral without context.`;

const FREELANCE = `Subject: An idea for [Business/Product]
Hi [Name],
I came across [Business/Product] and noticed [a specific problem or improvement opportunity].
I work on [specific service], and I had an idea for how [proposed solution] could help with [potential business outcome].
I've previously worked on [relevant project or client work], so here's an example of what I can do: [portfolio link].
Would you be open to me sharing a few ideas for [Business/Product]?
Best,
[Your Name]
Why it works: it opens a conversation around a business problem instead of asking someone to buy services.`;

const FOLLOW_UP = `Subject: Re: [Original Subject]
Hi [Name],
Just following up on my previous email about [role, project, or opportunity].
I'm still interested because [short, genuine reason], and I thought my experience with [relevant skill or project] might be worth considering.
Would this be relevant to your team at the moment?
Thanks,
[Your Name]
Why it works: it reminds the reader without demanding a response or repeating the whole pitch.`;

export const TEMPLATES: Record<Goal, string[]> = {
  join_startup: [JOIN_STARTUP_SPECIFIC, JOIN_STARTUP_CASUAL, JOIN_STARTUP],
  role: [ROLE, JOIN_STARTUP_SPECIFIC],
  referral: [REFERRAL],
  freelance: [FREELANCE],
  follow_up: [FOLLOW_UP],
};
