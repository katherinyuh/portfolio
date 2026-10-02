/** One line of the pros / cons description shown with the Initial version: a thumbs-up or thumbs-down icon and its text. */
export type BeforeNote = { icon: "up" | "down"; text: string };

/** One item in a MediaRow. `ratio` is width / height, so items of different pixel sizes line up. */
export type MediaRowItem =
  | { kind: "video"; src: string; alt: string; ratio: number }
  | { kind: "image"; src: string; alt: string; ratio: number; width: number; height: number };

/** One photo in the photo gallery (hover to tilt it and show its caption). Leave `src` out until the image is added (a plain tile shows instead). */
export type PhotoGalleryItem = {
  src?: string;
  alt: string;
  /** Shown in place of the mouse pointer while hovering the photo. */
  caption: string;
  /** width / height of the photo. */
  ratio: number;
  /** CSS object-position, to choose which part of the photo stays visible when it is cropped. */
  position?: string;
  /** Span the full row instead of half of it. */
  wide?: boolean;
};

/** One card in a CardRow: a bold title with a few short lines under it. */
export type CardRowItem = {
  title: string;
  points: string[];
  /** A small picture under the title (e.g. an emoji), shown at half its pixel size. */
  image?: { src: string; alt: string; width: number; height: number };
  /** Keep the card here but don't show it. */
  hidden?: boolean;
};

export type CaseStudyBlock =
  /** `content` paragraphs may use **double asterisks** for bold. A line that is bold from start to end with no full stop (e.g. "**Collaboration**") becomes a small sub-heading for the paragraph after it. */
  | { type: "text"; label?: string; heading?: string; content?: string | string[] }
  | { type: "image"; caption: string }
  /** `width: "prose"` narrows it to the same width as the text column, instead of the page's full width.
      `tightY`: 24px of padding above and below the media at every width, instead of growing on sm screens and up.
      `stacked`: the items sit one above the other instead of side by side. */
  | { type: "mediaRow"; items: MediaRowItem[]; width?: "prose"; tightY?: boolean; stacked?: boolean }
  | { type: "video"; src: string; alt: string; ratio: number; width?: "prose"; tightY?: boolean }
  /** `padding` overrides the frame's default even inset on every side - pass Tailwind padding classes, e.g.
      "pt-6 pr-6" to drop the left/bottom inset and let the image sit flush against those two edges. */
  | { type: "imageFrame"; src: string; alt: string; width: number; height: number; padding?: string }
  | { type: "cards"; items: CardRowItem[] }
  /** A closing line at the end of a case study, in the same type as the case study title. */
  | { type: "closing"; text: string }
  | { type: "photoGallery"; items: PhotoGalleryItem[] }
  | {
      type: "mentalModels";
      video?: string;
      videoRatio?: number;
      /** The platforms the design drew on. They wait off to `side` and slide in around the video on scroll. */
      references?: { src: string; alt: string; width: number; height: number; displayWidth: number; side: "left" | "right" }[];
    }
  | { type: "beforeAfter"; beforeImage?: string; afterImage?: string; beforeVideo?: string; afterVideo?: string; beforeLabel?: string; afterLabel?: string; caption?: string; beforeRatio?: number; afterRatio?: number; beforeNotes?: BeforeNote[]; beforeNotesPosition?: "right" | "below" };
export type Project = {
  id: string;
  title: string;
  company: string;
  year: string;
  category: "Product" | "Brand";
  tags: string[];
  description: string;
  thumbnail: string;
  /** Pictures shown in the scrolling strip on the list view, in order. Defaults to the thumbnail and hero. `ratio` is width / height. */
  gallery?: {
    src: string;
    alt?: string;
    /** Shape of the tile in the strip (width / height). */
    ratio: number;
    /** Fill the whole tile and crop the picture to it (for photos), instead of fitting it inside with padding (for mock-ups). */
    cover?: boolean;
    /** CSS object-position for the crop. */
    position?: string;
  }[];
  hero?: string;
  /** Looping clip shown in place of `hero` on the case study page. `box` is where the clip sits inside the hero frame, as % of the frame (the frame's own colour shows around it). */
  heroVideo?: { src: string; box: { x: number; y: number; w: number; h: number } };
  /** Short demo clip (in /public/videos) that plays when the project card is hovered. */
  video?: string;
  /** Company logo shown on the project cards instead of the name. `dark` is the dark-theme version; leave it out and the light one is shown as a white silhouette in dark mode. */
  logo?: { light: string; dark?: string };
  /** Width / height of the thumbnail, so cards can show it uncropped. Defaults to 4:3. */
  thumbnailRatio?: number;
  /** Width / height of the hero image on the case study page. Defaults to thumbnailRatio. */
  heroRatio?: number;
  /** Shown under the title on the case study page. Defaults to the site role. */
  role?: string;
  /** No case study yet: the canvas card shows "Coming soon" instead of the link, and the card does not open. */
  comingSoon?: boolean;
  featured?: boolean;
  slug: string;
  caseStudy?: CaseStudyBlock[];
  liveUrl?: string;
};

export const siteConfig = {
  name: "Katherine Liu",
  role: "Product Designer",
  location: "San Francisco Bay Area",
  bio: "Product designer with B2B experience, coding knowledge, and an endless love for 🍚.",
  email: "katherinyuh@ucdavis.edu",
};

// Where /resume sends visitors (the page is there so the visit is counted in analytics).
export const resumeUrl =
  "https://drive.google.com/file/d/1z5Y7ExbQNaP_qvTs5CdgIhra0BTofc9Q/view?usp=sharing";

export const navLinks = [
  { label: "Work", href: "/", icon: "briefcase" },
  { label: "About", href: "/about", icon: "user" },
  { label: "Resume", href: "/resume", icon: "file-text", external: true },
];

export const socials = [
  { label: "LinkedIn", href: "https://linkedin.com/in/katherinyuh" },
  { label: "Clubly", href: "https://clubly.org" },
  { label: "Email", href: "mailto:katherineliu2005@gmail.com" },
];

export const projects: Project[] = [
  {
    id: "1",
    title: "Industrial analytics dashboard redesign",
    company: "Laminar",
    year: "2025",
    category: "Product",
    tags: ["User Research", "Product Design", "Figma"],
    description:
      "Streamlining industrial analytics for Laminar's Insights platform to boost adoption and align with facility managers' workflows.",
    thumbnail: "/images/laminar/insights.svg",
    gallery: [
      { src: "/images/laminar/insights.svg", ratio: 2000 / 1160 },
      { src: "/images/laminar/summary-hover.svg", ratio: 2000 / 1160 },
      { src: "/images/laminar/team.png", alt: "Laminar co-founders & interns", ratio: 2000 / 1160 },
    ],
    hero: "/images/laminar/insights.svg",
    logo: { light: "/images/logos/laminar-light.svg", dark: "/images/logos/laminar-dark.svg" },
    thumbnailRatio: 1280 / 832,
    heroRatio: 1280 / 832,
    featured: true,
    role: "Product Design Intern",
    slug: "route-optimization",
    caseStudy: [
      {
        type: "text",
        content: [
          "**As the team’s official designer, I led the effort by synthesizing user interviews and past customer feedback into a flexible navigation system that aligned with facility managers’ workflows and accommodated diverse user needs.** The project’s goal was to drive higher adoption and customer retention rates.",
          "During this memorable summer, I was a product design intern at Laminar, a clean-tech startup that uses patented inline sensors and AI to modernize fluid systems in manufacturing. My favorite (hence the case study dedication 🌟) of the four projects I worked on was redesigning the summary page of Insights, a platform where customers view industrial process analytics.",
        ],
      },
      {
        type: "text",
        label: "Problem",
        heading: "Users struggle with Insights’ layout and overwhelming data",
        content:
          "Analytics showed that less than 28% of users regularly used Laminar’s Insights dashboard. Despite the platform’s potential, customers weren’t using it consistently. The Summary page in particular was overwhelming: it displayed too much data at once, making it difficult to understand and identify key performance metrics quickly. This discouraged repeat use and limited adoption.",
      },
      {
        type: "text",
        label: "Outcome",
        content:
          "Success will be measured over time by increased adoption, specifically, how often customers return to the Summary page. Because Laminar has a 1-man developer team, shipping new features takes longer, but I kept momentum by documenting through Jira tickets. These have already been triaged and added to the product roadmap, serving as a foundation for the engineering team to build on and ensure that future iterations stay aligned with user needs, making it easier for the team to continue improving the platform.",
      },
      {
        type: "text",
        label: "Decisions",
        heading: "How might I design the Summary page so all users can quickly find key data, understand it, and act on it?",
        content:
          "I began by interviewing team members who had worked directly with clients to gather recurring feedback, and I reviewed past research to build context around known problems. To validate and deepen these insights, I interviewed with a customer about their current experience and pain points. From there, I began ideating features to improve the Summary page (after rebuilding the Summary page in Figma from scratch):",
      },
      {
        type: "text",
        heading: "Customizable metric prioritization",
        content:
          "Drag-and-drop rows to allow users to quickly customize the order of essential metrics, aligning with familiar spreadsheet mental models and offering a more flexible and personalized experience than alternatives like arrow controls or preset sorting.",
      },
      {
        type: "imageFrame",
        src: "/images/laminar/summary-hover.svg",
        alt: "The Summary page with a hovered column header and a drag handle for reordering metrics",
        width: 1280,
        height: 832,
      },
      {
        type: "text",
        heading: "Actionable issue alerts",
        content:
          "Added coloured warning icons to flag issues directly in applicable rows with an expandable dropdown that provides context and (in the future) root cause recommendations, shifting Insights from passive reporting to actionable guidance.",
      },
      {
        type: "beforeAfter",
        beforeImage: "/images/laminar/alerts-original.svg",
        afterVideo: "/videos/laminar-warning-dropdown.mp4",
        beforeRatio: 1280 / 832,
        afterRatio: 1920 / 1240,
        beforeLabel: "Original version",
        afterLabel: "Redesign version",
      },
      {
        type: "text",
        heading: "Making graph data understandable",
        content:
          "Currently, sensor data is displayed as a dense chart overlay, but the number of lines makes it overwhelming and difficult to interpret. To address this, I grouped traces by category and organized them into tabs, creating space for explanations of each trace and making the information more digestible",
      },
      {
        type: "beforeAfter",
        beforeImage: "/images/laminar/graph-original.avif",
        afterImage: "/images/laminar/graph-redesign.svg",
        beforeRatio: 1333 / 1476,
        afterRatio: 850 / 762,
        beforeLabel: "Original version",
        afterLabel: "Redesign version",
      },
      {
        type: "text",
        label: "Takeaways",
        heading: "Adapt research methods",
        content:
          "When I couldn’t connect directly with customers, I learned to pivot by being resourceful: interviewing team members, reviewing past feedback, and creating research questions that followed best practices for my two research groups.",
      },
      {
        type: "text",
        heading: "Work independently and proactively",
        content:
          "As the only design intern, I had to take initiative and communicate consistently. Regular check-ins, open documentation, and sharing my work transparently showed me how much impact clear communication can have.",
      },
      {
        type: "text",
        heading: "My internship wrapped:",
      },
      {
        type: "cards",
        items: [
          {
            title: "Longest time spent on Figma (my screen time was only on for the last few weeks)",
            points: ["5 h 22 m on September 3rd"],
          },
          { title: "Jokes told", points: ["1 (found on my About page!)"] },
          {
            title: "Most used emote",
            points: [],
            image: { src: "/images/laminar/emote-thumbs-up.png", alt: "A smiling yellow blob giving a thumbs up", width: 36, height: 36 },
          },
        ],
      },
      {
        type: "photoGallery",
        items: [
          {
            src: "/images/laminar/team.png",
            alt: "The Laminar co-founders and interns standing together beside the company door",
            caption: "Laminar co-founders & interns",
            ratio: 1280 / 832,
            wide: true,
          },
        ],
      },
      { type: "closing", text: "Thank you for checking this out!" },
    ],
  },
  {
    id: "2",
    title: "University event discovery and management platform",
    company: "Clubly",
    year: "2025",
    category: "Product",
    tags: ["Mobile", "Design Systems", "Prototyping"],
    description:
      "Launching Clubly's events feature to help 35,000+ UC Davis students find events that fit their interests while enabling clubs to grow attendance.",
    thumbnail: "/images/clubly-card-v2.webp",
    gallery: [
      { src: "/images/clubly-card-v2.webp", ratio: 2000 / 1160 },
      { src: "/images/clubly-student-view.svg", ratio: 1440 / 836 },
      { src: "/images/team/spring-2026.png", ratio: 2000 / 1333 },
    ],
    hero: "/images/clubly.webp",
    heroVideo: { src: "/videos/clubly-hero.mp4", box: { x: (164 / 1708) * 100, y: (20 / 840) * 100, w: (1378 / 1708) * 100, h: (798 / 840) * 100 } },
    logo: { light: "/images/logos/clubly-light.svg", dark: "/images/logos/clubly-dark.svg" },
    video: "/videos/clubly-create-event.mp4",
    thumbnailRatio: 2000 / 1160,
    heroRatio: 1708 / 840,
    slug: "clubly",
    liveUrl: "https://clubly.org/events",
    caseStudy: [
      {
        type: "text",
        label: "What's Clubly?",
        content: [
          "Clubly, released by Aggieworks in February 2024, is a platform that connects 35,000+ UC Davis students with 209 clubs while giving admins tools to manage profiles and cultivate year-round engagement.",
          "**As the sole product designer, I designed the events page on Clubly to let students find events that match their interests and schedules, and to help clubs grow attendance and build stronger communities.**",
          "I led user interviews, prototyped in Figma, and ran usability tests to refine the design. Since January 2025, I've been working with 5 engineers, 2 product managers, and 1 product marketer on this project.",
        ],
      },
      {
        type: "text",
        label: "Problem",
        heading: "Existing ways to find and promote club events aren’t effective",
        content:
          "Despite UC Davis' abundance of clubs, students still struggle to find events, relying on word of mouth, flyers, or Instagram. This fragmented process wastes time, causes missed opportunities, and leaves many overwhelmed or missing out. Events can also feel less compelling when students don't have friends to attend with. Meanwhile, club admins invest significant effort and resources, but low turnout limits impact and motivation.",
      },
      {
        type: "text",
        label: "Solution & Outcomes",
        heading: "Club event creation and exploration on one platform",
        content:
            "Clubly makes events more discoverable and personalized by aligning with students’ interests, schedules, and social circles. Students find events that matter to them and bring friends along, while clubs see higher turnout and stronger fundraising. We launched the first version of our website in spring 2026, and since then, **200+ events** have been posted and we have **15k+ users**.",
          },
      {
        type: "video",
        src: "/videos/clubly-student-view.mp4",
        alt: "The Clubly student view: scrolling the events list, with filters for days, categories and extras",
        ratio: 1920 / 1112,
      },
      {
        type: "text",
        label: "Decisions",
        heading: "Converting findings and insights into features",
        content: "To better understand the current experience that students and club admins have with club events, we interviewed a total of **8 students** and **12 club admins** to identify pain points and refine gesture requirements. From our user interviews, I synthesized and ideated:",
      },
      {
        type: "text",
        heading: "Designing around familiar mental models",
        content:
          "The tools club admins already use (such as social media, Canva, and Google Workspace) informed how I structured interactions. By matching familiar patterns such as button order and layout, I aimed to reduce friction and make the new flow feel intuitive.",
      },
      {
        type: "mentalModels",
        video: "/videos/familiar-mental-models.mp4",
        videoRatio: 1280 / 744,
        references: [
          { src: "/images/familiar/canva.png", alt: "Canva's menu, with Move to Trash last and boxed in red", width: 268, height: 344, displayWidth: 170, side: "left" },
          { src: "/images/familiar/discord.png", alt: "Discord's menu, with Delete Message last and boxed in red", width: 259, height: 339, displayWidth: 170, side: "right" },
          { src: "/images/familiar/instagram.png", alt: "Instagram's new post screen, with Recents and Drafts boxed in red", width: 172, height: 222, displayWidth: 110, side: "left" },
          { src: "/images/familiar/drive.png", alt: "Google Drive's file list, with every item in the same row and boxed in red", width: 461, height: 243, displayWidth: 260, side: "right" },
        ],
      },
      {
        type: "text",
        heading: "Supporting multi-day events",
        content:
          "Some events, like Design Interactive’s annual Davis Design Fest, spanned multiple days. To accommodate these, I designed an “add another day” option, letting admins customize times for each day.",
      },
      {
        type: "beforeAfter",
        beforeImage: "/images/Multi-day Initial.svg",
        afterImage: "/images/Multi-day Current.svg",
        beforeRatio: 1440 / 832,
        afterRatio: 1440 / 836,
        beforeLabel: "Initial version",
        afterLabel: "Current version",
      },
      {
        type: "text",
        heading: "Expanding awareness with filters",
        content:
          "Club admins struggled to attract members outside their immediate networks (e.g., it’s difficult to get non-tech students to attend events by tech clubs). Students also worried about missing out on interesting events they didn’t know about. To address both, I integrated filters by category, date, and “extras” (free food, merch, rides, raffles) to improve discovery and attendance.",
      },
      {
        type: "mediaRow",
        items: [
          { kind: "video", src: "/videos/filters-days.mp4", alt: "Filtering events by day: hovering a day highlights its row and checkbox", ratio: 536 / 652 },
          { kind: "video", src: "/videos/filters-categories.mp4", alt: "Filtering events by category: hovering a category highlights its row and checkbox", ratio: 536 / 652 },
          { kind: "image", src: "/images/filters-extras.png", alt: "Extras filter: free food, free merchandise, raffle and rides provided, each with a count and a checkbox", ratio: 536 / 652, width: 273, height: 330 },
        ],
      },
      {
        type: "text",
        heading: "Admin card layout",
      },
      {
        type: "beforeAfter",
        beforeImage: "/images/Admin Card_ Initial.svg",
        afterImage: "/images/Admin Card_ Current.svg",
        beforeRatio: 816 / 208,
        beforeLabel: "Initial version",
        afterLabel: "Current version",
        beforeNotesPosition: "below",
        beforeNotes: [
          { icon: "down", text: "UX Law of Proximity" },
          { icon: "down", text: "Users had trouble differentiating the buttons" },
        ],
      },
      {
        type: "text",
        heading: "Student card layout",
      },
      {
        type: "beforeAfter",
        beforeImage: "/images/Student Card_ Initial.svg",
        afterImage: "/images/Student Card_ Current.svg",
        beforeRatio: 296 / 344,
        beforeLabel: "Initial version",
        afterLabel: "Current version",
        beforeNotesPosition: "right",
        beforeNotes: [
          { icon: "up", text: "Date and time first" },
          { icon: "up", text: "Similar to current cards" },
          { icon: "down", text: "Cuts off graphic" },
        ],
      },
      {
        type: "text",
        label: "Next steps",
      },
      {
        type: "cards",
        items: [
          { title: "Immediate", points: ["Implement feedback from usability testing on the student view side"] },
          { title: "Short-term", points: ["Begin user research for a student dashboard"] },
          { title: "Long-term", points: ["Begin user research for a student dashboard"], hidden: true },
        ],
      },
      {
        type: "text",
        label: "Takeaways",
        heading: "Techincal feasibility",
        content:
          "I initially focused only on UI implementation and overlooked broader technical requirements. In future projects, I’ll aim to holistically collaborate more closely with engineers from the beginning to align on technical scope and constraints (I realized that gradient borders were not fun to code and we weren't able to include the design 😢).",
      },
      {
        type: "text",
        heading: "Collaboration",
        content: [
          "Working with PMs, engineers, and graphic designers expanded my understanding of cross-functional teamwork. It was both insightful and rewarding to contribute to a shared vision while learning from my teammates’ expertise.",
        ],
      },
      {
        type: "photoGallery",
        items: [
          { src: "/images/team/pizookie.jpg", alt: "Three pizookies on a wooden table", caption: "Quarterly BJ's pizookie meal", ratio: 688 / 724 },
          { src: "/images/team/kbbq.jpg", alt: "Grilling meat at a Korean BBQ table surrounded by side dishes", caption: "Fall quarter 2025 team social — KBBQ", ratio: 688 / 724 },
          { src: "/images/team/spring-2026.png", alt: "The Clubly team standing together on a tree-lined campus road", caption: "Spring quarter 2026 Clubly photoshoot", ratio: 1408 / 755, wide: true, position: "50% 30%" },
        ],
      },
      { type: "closing", text: "Thank you for checking this out!" },
    ],
  },
  {
    id: "3",
    title: "Modern VS Code tooling for IBM Z mainframe development",
    company: "IBM",
    year: "2026",
    category: "Product",
    tags: ["Enterprise UX", "B2B", "Design Systems"],
    description:
      "Shipped an unused-variable detection feature for IBM Z Open Editor, a VS Code extension with 200K+ installs",
    thumbnail: "/images/ibm-card-v2.png",
    gallery: [
      // `cover: true` so the card draws the image edge-to-edge with no padding of its own - the Figma
      // export already has its cream margin baked in, so adding our usual contain-mode inset on top of
      // that was doubling up the border (worse on the right/bottom, where the two insets didn't line up).
      { src: "/images/ibm-card-figma.png", ratio: 1600 / 1197, cover: true },
      { src: "/images/ibm/intern-photo.webp", alt: "Katherine standing beside the IBM logo on the wall", ratio: 2000 / 1160 },
    ],
    hero: "/images/ibm.webp",
    logo: { light: "/images/logos/ibm-light.svg", dark: "/images/logos/ibm-dark.svg" },
    thumbnailRatio: 2000 / 1160,
    heroRatio: 2000 / 983,
    featured: true,
    slug: "ibm",
    caseStudy: [
      {
        type: "text",
        heading: "Case study in progress!",
        content:
          "I'm still working on putting this case study together, but I wanted to share my work in the meantime. There are a few things I'm still refining and documenting, but I hope this gives you a glimpse into the project and my design process.",
      },
      {
        type: "text",
        label: "IBM Z Open Editor",
        content: [
          "IBM Z Open Editor is a VS Code extension for mainframe development with 200,000+ installs. IBM is moving developers off its older Eclipse-based IDE and onto VS Code, and this feature was one of the gaps between the two. The backend logic was already built, so engineering was waiting on design to ship it. When engineering set a ship date, I had about three weeks left, and I worked with the developer on US East Coast and my design lead in Bangalore to get there.",
          "As a design intern on IBM's Z DevOps team, I designed how IBM Z Open Editor tells COBOL developers when a variable they declared is no longer used. I took the feature from competitive analysis and journey mapping through four concepts to a final recommendation, then refined it with engineering until it shipped.",
        ],
      },
      {
        type: "text",
        label: "Problem",
        heading: "Developers aren't told when a variable they declared goes unused",
        content: [
          "When developers refactor COBOL, variables from the old logic get left behind, and Z Open Editor never flags them. Newer developers don't know to look, so they find out in code review. Experienced developers switch to the older Eclipse IDE to run a manual check that goes stale as soon as they keep editing.",
          "**How might I surface unused variables so early tenure developers notice them and experienced developers can manage them without leaving VS Code?**",
        ],
      },
      {
        type: "imageFrame",
        src: "/images/ibm-card-v2.png",
        alt: "A COBOL file in VS Code with four unused tax and deduction variables, none of them flagged in the Problems panel",
        width: 1379,
        height: 800,
        padding: "pt-6 pr-6",
      },
      {
        type: "text",
        label: "Solution",
        heading: "Unused variables flagged automatically, from first signal to fix, inside VS Code",
        content:
          "Unused variables are now dimmed as soon as they stop being referenced, with a hover explanation, a Quick Fix, and a Problems panel list that stays current as developers edit. The feature shipped on August 21, 2026, on the date engineering set. Since Z Open Editor runs on-premises, usage data isn't available yet; my mentor will share impact numbers as they come in.",
      },
      {
        type: "video",
        src: "/videos/ibm-single-unused-variable.mp4",
        alt: "Single unused variable",
        ratio: 2786 / 1718,
        width: "prose",
        tightY: true,
      },
      {
        type: "text",
        label: "Key decisions",
        heading: "Designing for two developers who feel the same problem differently",
        content:
          "I worked from two personas IBM's researchers had defined: Deb, an early-tenure developer, and Kathleen, an experienced z/OS developer. Mapping their journeys showed they needed different things. Deb needed to be told unused variables exist, and Kathleen needed a check she could trust while she kept editing. Each decision below serves one or both of them.",
      },
      {
        type: "text",
        heading: "A quiet signal the moment a variable goes unused",
        content: [
          "I compared how seven languages handle unused variables in VS Code. Almost all treat them as code quality hints, not errors, and the most common cue is dimming, because developers don't want to be interrupted while scanning code. I also explored a louder squiggly underline and a banner above the editor, but both added noise, especially in large COBOL files.",
          "So unused variables are dimmed right where the developer is working, as soon as they become unused. For Deb, that closes the gap my research kept pointing to: developers can't investigate issues they're never told about.",
        ],
      },
      {
        type: "imageFrame",
        src: "/images/ibm/dimmed-unused-variable.svg",
        alt: "Dimmed unused variable",
        width: 813,
        height: 486,
      },
      {
        type: "text",
        heading: "A list that stays current, so developers don't have to remember",
        content: [
          "Kathleen's real problem wasn't switching to Eclipse. It was that the Eclipse check is a snapshot, so it's outdated the moment she makes another change, and she loses confidence mid-refactor.",
          "The Problems panel keeps a running list of unused variables that updates automatically as she edits, and a status bar badge shows the count for the file. She can jump from the list to each variable without leaving VS Code or keeping track of when she last checked.",
        ],
      },
      {
        type: "video",
        src: "/videos/ibm-problems-panel.mp4",
        alt: "Problems panel",
        ratio: 1630 / 488,
        width: "prose",
        tightY: true,
      },
      {
        type: "text",
        heading: "One path from noticing to fixing",
        content: [
          "The competitive analysis showed developers expect every flag to come with a way to act on it. Hovering over a dimmed variable explains that it's declared but never referenced, and a Quick Fix removes it in one click, from the editor or the Problems panel.",
          "I kept the wording short after the engineer building it pointed out that COBOL developers would see extra explanation as clutter. The dimmed text already shows where the variable is, so the hover only needs to say why.",
        ],
      },
      {
        type: "mediaRow",
        width: "prose",
        tightY: true,
        stacked: true,
        items: [
          { kind: "video", src: "/videos/ibm-inline-hover.mp4", alt: "In line hover", ratio: 1632 / 688 },
          { kind: "video", src: "/videos/ibm-quick-fix.mp4", alt: "Quick fix", ratio: 1632 / 688 },
        ],
      },
      { type: "closing", text: "Thank you for checking this out!" },
    ],
  },
  {
    id: "4",
    title: "Open-source delivery route optimization for small businesses",
    company: "Benevolent Bandwidth",
    year: "2026",
    category: "Brand",
    tags: ["Branding", "Web Design", "Accessibility"],
    description:
      "Building an open-source route-planning tool to help small businesses eliminate manual, hours-long delivery planning.",
    thumbnail: "/images/benevolent-bandwidth-card.svg",
    gallery: [{ src: "/images/benevolent-bandwidth-card.svg", ratio: 1440 / 835 }],
    hero: "/images/benevolent-bandwidth.webp",
    logo: { light: "/images/logos/benevolent-bandwidth.png" },
    thumbnailRatio: 1440 / 835,
    heroRatio: 2000 / 983,
    comingSoon: true,
    slug: "benevolent-bandwidth",
  },
];
