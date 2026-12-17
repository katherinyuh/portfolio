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
/** Zoom in on part of a video between two moments of it (in seconds). The box shown starts at x, y (shares of the
    video's width and height, from the top left) and is 1/scale of the video wide and tall. */
export type VideoZoom = { from: number; to: number; x: number; y: number; scale: number };

/** One persona card: avatar and name on top, then what gets in their way and what they need. */
export type Persona = { name: string; role: string; avatar: string; painPoint: string; need: string };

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
  | { type: "text"; label?: string; heading?: string; content?: string | string[]; /** A note on a red tint, 20px padding, square corners. */ callout?: boolean }
  | { type: "image"; caption: string }
  /** `width`: no longer changes anything. Every picture and video now sits in the case study's one column, the same
      width as the text; kept so existing entries still type-check.
      `tightY`: 24px of padding above and below the media at every width, instead of growing on sm screens and up.
      `stacked`: the items sit one above the other instead of side by side. */
  | { type: "mediaRow"; items: MediaRowItem[]; width?: "prose"; tightY?: boolean; stacked?: boolean }
  | { type: "video"; src: string; alt: string; ratio: number; width?: "prose"; /** The video is a whole app window: round its corners like a macOS window, as on the home page card mock-ups. */ windowCorners?: boolean; zoom?: VideoZoom }
  | { type: "personas"; items: Persona[] }
  /** `padding` overrides the frame's default even inset on every side - pass Tailwind padding classes, e.g.
      "pt-6 pr-6" to drop the left/bottom inset and let the image sit flush against those two edges. */
  | { type: "imageFrame"; src: string; alt: string; width: number; height: number; padding?: string }
  | { type: "cards"; items: CardRowItem[] }
  /** A closing line at the end of a case study, in the same type as the case study title. */
  | { type: "closing"; text: string }
  | { type: "photoGallery"; items: PhotoGalleryItem[] }
  /** A design with numbered markers on it and an explanation for each number underneath. `x`/`y` are % of the picture. */
  | { type: "annotatedImage"; src: string; alt: string; width: number; height: number; title?: string; annotations: { x: number; y: number; text: string; /** Platform screenshots shown while the number is hovered. */ references?: { src: string; alt: string; width: number; height: number; displayWidth: number }[]; cardSide?: "left" | "right" }[] }
  /** Clubly's Days, Categories and Extras filters, played as a live demo (pointer hovering and ticking rows). */
  | { type: "clublyFilters" }
  | {
      type: "mentalModels";
      video?: string;
      videoRatio?: number;
      /** The platforms the design drew on, on `side` of the video. They stay in view as you scroll. */
      references?: { src: string; alt: string; width: number; height: number; displayWidth: number; side: "left" | "right" }[];
    }
  | { type: "beforeAfter"; beforeImage?: string; afterImage?: string; beforeVideo?: string; afterVideo?: string; beforeLabel?: string; afterLabel?: string; caption?: string; beforeRatio?: number; afterRatio?: number; beforeNotes?: BeforeNote[]; beforeNotesPosition?: "right" | "below"; /** The Current version's picture box is as tall as the Initial version's. */ matchHeights?: boolean; /** Fixed height in px for the Initial version's picture; its width follows its shape. */ beforeHeight?: number };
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
  logo?: { light: string; dark?: string; /** px added to the logo's height in the Carousel's caption, centred on the year's digits. */ extra?: number };
  /** Width / height of the thumbnail, so cards can show it uncropped. Defaults to 4:3. */
  thumbnailRatio?: number;
  /** Width / height of the hero image on the case study page. Defaults to thumbnailRatio. */
  heroRatio?: number;
  /** Shown under the hero on the case study page, beside the role (always Product Designer). Each is left out
      when not set. `team` is one line per entry. */
  timeline?: string;
  team?: string[];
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
  bio: "Product designer with B2B experience, technical knowledge, and an endless love for 🍚.",
  email: "katherinyuh@ucdavis.edu",
  url: "https://katliu.design",
  /** What search results and link previews say about the site: the bio's facts, without the emoji. */
  description:
    "Katherine Liu is a product designer with B2B experience and technical knowledge, studying Cognitive Science at UC Davis. Previously a product design intern on IBM's Z DevOps team.",
};

// Where /resume sends visitors (the page is there so the visit is counted in analytics).
export const resumeUrl =
  "https://drive.google.com/file/d/1z5Y7ExbQNaP_qvTs5CdgIhra0BTofc9Q/view?usp=sharing";

export const navLinks = [
  { label: "Work", href: "/", icon: "briefcase" },
  // Fun (/fun) is hidden for now: put this line back to show it again, and flip FUN_HIDDEN in src/app/fun/page.tsx.
  // { label: "Fun", href: "/fun", icon: "smile" },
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
    timeline: "June – September 2025",
    team: ["1 developer"],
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
        type: "video",
        src: "/videos/laminar-metric-reorder.mp4",
        alt: "Reordering the Summary page's metrics by dragging a column header to a new spot",
        ratio: 2560 / 1664,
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
    logo: { light: "/images/logos/clubly-light.svg", dark: "/images/logos/clubly-dark.svg", extra: 2 },
    video: "/videos/clubly-create-event.mp4",
    thumbnailRatio: 2000 / 1160,
    heroRatio: 1708 / 840,
    slug: "clubly",
    timeline: "January 2025 – Present",
    team: ["1 product manager", "2 marketers", "3 developers"],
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
          "The tools club admins already use informed how I structured interactions. By matching familiar patterns such as button order and layout, I aimed to reduce friction and make the new flow feel intuitive.",
      },
      {
        type: "annotatedImage",
        src: "/images/clubly-events-annotated.png",
        alt: "The Clubly admin events page: Published and Drafts tabs, and event cards with Edit, Registration and Delete buttons",
        width: 1440,
        height: 836,
        annotations: [
          { x: 43, y: 20.1, text: "A Drafts tab beside Published, like Instagram's drafts",
            references: [{ src: "/images/familiar/instagram.png", alt: "Instagram's new post screen, with Recents and Drafts boxed in red", width: 516, height: 666, displayWidth: 150 }] },
          { x: 28.1, y: 43, text: "Events listed as rows in a table, like files in Google Drive",
            cardSide: "left",
            references: [{ src: "/images/familiar/drive.png", alt: "Google Drive's file list, with every item in the same row and boxed in red", width: 1383, height: 729, displayWidth: 300 }] },
          { x: 91.2, y: 50, text: "Delete sits at the bottom of the buttons, like the menus in Canva and Discord",
            cardSide: "right",
            references: [
              { src: "/images/familiar/canva.png", alt: "Canva's menu, with Move to Trash last and boxed in red", width: 804, height: 1032, displayWidth: 150 },
              { src: "/images/familiar/discord.png", alt: "Discord's menu, with Delete Message last and boxed in red", width: 777, height: 1017, displayWidth: 150 },
            ] },
        ],
      },
      {
        type: "text",
        heading: "Supporting multi-day events",
        content:
          "Some events, like Design Interactive’s annual Davis Design Fest, spanned multiple days. To accommodate these, I designed an “add another day” option, letting admins customize times for each day.",
      },
      {
        type: "video",
        src: "/videos/clubly-multi-day-v8.mp4",
        alt: "Adding another day to an event: clicking Add another day, picking its date from the calendar and its start and end times from the time menus, then removing it",
        ratio: 1440 / 836,
      },
      {
        type: "text",
        heading: "Expanding awareness with filters",
        content:
          "Club admins struggled to attract members outside their immediate networks (e.g., it’s difficult to get non-tech students to attend events by tech clubs). Students also worried about missing out on interesting events they didn’t know about. To address both, I integrated filters by category, date, and “extras” to improve discovery and attendance.",
      },
      { type: "clublyFilters" },
      {
        type: "text",
        heading: "Admin card layout",
      },
      {
        type: "beforeAfter",
        beforeImage: "/images/Admin Card_ Initial.svg",
        afterImage: "/images/Admin Card_ Current.svg",
        beforeRatio: 816 / 208,
        afterRatio: 892 / 240,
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
        beforeHeight: 300,
        beforeLabel: "Initial version",
        afterLabel: "Current version",
        beforeNotesPosition: "right",
        matchHeights: true,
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
    title: "VS Code tooling for IBM Z development",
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
    timeline: "June – September 2026",
    team: ["1 mentor", "1 product manager", "2 developers"],
    caseStudy: [
      {
        type: "text",
        callout: true,
        heading: "Case study in progress!",
        content:
          "I'm still working on putting this case study together, but I wanted to share my work in the meantime. There are a few things I'm still refining and documenting, but I hope this gives you a glimpse into the project and my design process.",
      },
      {
        type: "text",
        label: "Overview",
        content: [
          "Many experienced developers at IBM still work in Eclipse, an older development tool, while new hires work in VS Code. IBM wants to move to VS Code as part of a bigger push to modernize development. As experienced developers retire, the newer developers replacing them expect to keep using the tools they know, so they can work more independently and start contributing sooner. But for experienced developers to make the switch, VS Code needs to do what Eclipse already does.",
          "**Business goal: drive VS Code adoption to modernize development and help new developers become productive faster.**",
          "I was the sole designer on a feature for IBM Z Open Editor that closes one of those gaps: telling developers when a variable they declared is no longer used. I worked on it over 7 weeks alongside other projects and took it from zero to one, with guidance from my mentor, Hetal. Saile and Subhayu, the engineers, had already built the logic and were waiting on design, and Luis, our PM, gave me the business context.",
        ],
      },
      {
        type: "text",
        label: "Problem",
        heading: "Without feedback on unused variables, developers struggle to identify unnecessary code and potential mistakes",
        content: [
          "After decades of changes and handoffs, IBM's mainframe programs are full of variables nobody is sure they still need. An unused variable is like a color style in a Figma file that no layer uses anymore: it doesn't break anything, but it clutters the file, and without feedback nobody can tell if it's a leftover or something someone meant to apply and missed.",
        ],
      },
      {
        type: "personas",
        items: [
          {
            name: "Kathleen",
            role: "Experienced developer",
            avatar: "/images/ibm/avatar-kathleen.png",
            painPoint: "Switches back to Eclipse, where highlighting unused variables takes 4 actions and has to be re-run after every edit.",
            need: "Efficiency and continuity.",
          },
          {
            name: "Deb",
            role: "Early-tenure developer",
            avatar: "/images/ibm/avatar-deb.png",
            painPoint: "Gets no visual indicator in VS Code, so she only finds unused variables in code review.",
            need: "Visibility and actionability.",
          },
        ],
      },
      {
        type: "text",
        label: "Solution",
        heading: "Unused variables flagged automatically, from first signal to fix, inside VS Code",
        content:
          "Unused variables are dimmed in the editor, with a hover that explains why, a Quick Fix that removes them, and a Problems panel list that updates on its own as developers edit. No switching to Eclipse, no 4-step process, and no re-running the check after every edit. The feature is now live.",
      },
      {
        type: "video",
        src: "/videos/ibm-unused-variable-dimming.mp4",
        windowCorners: true,
        alt: "Typing a COBOL variable in VS Code that is dimmed and flagged as unused",
        ratio: 3804 / 2350,
        width: "prose",
      },
      {
        type: "text",
        label: "Research",
        heading: "Learning the mental models developers already have",
        content: [
          "Before ideating, I compared how Python, Java, TypeScript, C/C++, Rust, and Go handle unused variables in VS Code: their visual signals, explanations, and actions. How loudly an editor flags unused variables matched how strict the language is. Python and TypeScript just dim them, since the code still runs. COBOL runs with unused variables too, so a subtle signal fits.",
          "I used Bob and Copilot to find the most popular languages and their extensions, and asked for sources so I could verify. Bob also drafted sample code, but its description of the warnings didn't look right to me, so I ran the code in VS Code myself. Bob turned out to be wrong, so I based the analysis on what VS Code actually does.",
        ],
      },
      {
        type: "text",
        label: "Design decisions",
        heading: "A quiet signal, plus a list developers can come back to",
        content: [
          "**Dimming instead of a squiggly underline**",
          "My research showed that how loudly an editor flags unused variables matches how strict the language is. COBOL still runs with unused variables, so I dimmed them, the same quiet signal Python and TypeScript use. A squiggly underline is more visible, but it can read like an error and gets noisy in large files, and IBM's programs are full of variables nobody is sure they still need.",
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
        content: [
          "**Adding the Problems panel**",
          "Dimming alone can be easy to miss, and it doesn't give Kathleen a full picture. Without a list of unused variables in the file, she would still have a reason to go back to Eclipse.",
          "The Problems panel lists them live and updates as she edits, so she never has to re-run a check. It also sits where Eclipse's error log does, so it feels familiar. For Deb, it adds more signals: if she misses the dimming, she can still notice the panel or the status bar count.",
          "The underline on its own would have been simpler to build, and dimming with the Problems panel meant more to design and build. The team decided it was worth it to support both users and reduce long-term workflow friction.",
        ],
      },
      {
        type: "video",
        src: "/videos/ibm-kathleen-workflow-delete.mp4",
        alt: "Deleting code leaves four unused variables, which appear in the Problems panel and are removed with one Quick Fix",
        ratio: 3804 / 2350,
        width: "prose",
        windowCorners: true,
        // Trimmed to start just before the code is highlighted. In on the Problems panel once it fills in (2.0s),
        // out again once the Quick Fix has emptied it (7.7s).
        zoom: { from: 2.2, to: 8.2, x: 0.27, y: 0.5, scale: 2 },
      },
      {
        type: "text",
        label: "Iterations",
        heading: "Refining with engineering",
        content: [
          "During our call, Saile asked whether developers could fix all unused variables at once. I hadn't considered that, so I asked where developers would expect to find it before deciding where to put it. Based on his answer, I added \"Remove all unused variables in file\" to the Quick Fix menu.",
          "I also fleshed out the Problems panel. Each entry now explains why the variable is flagged, and developers can use Quick Fix straight from the panel, a pattern I saw across a few other languages when I revisited my competitive analysis.",
        ],
      },
      {
        type: "video",
        src: "/videos/ibm-problems-panel.mp4",
        alt: "Problems panel",
        ratio: 1630 / 488,
        width: "prose",
      },
      {
        type: "text",
        content: [
          "When Saile reviewed the additions, I learned not everything from other languages carried over. My hover and Quick Fix menus let developers suppress the warning or mark a variable as intentionally unused, but that wasn't possible. The only way to remove the dimming is turning the feature off, so I replaced those options with one that leads to settings.",
          "He also flagged the Problems panel copy. Details about where the variable was created were hard to provide and redundant, since the line number is already shown, and the extra words might make developers complain. I cut it down.",
          "For the final designs, I switched to Figma. I tried AI here too, but it couldn't get the details right, so I designed them myself to make sure everything was accurate.",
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
      {
        type: "text",
        label: "Outcome",
        heading: "Shipped, and complete for both developers",
        content: [
          "Deb now sees a signal while reviewing code, hovers to understand why it's flagged, and removes the unused variable in 2 clicks. For Kathleen, the Problems panel lists any unused variables her edits leave behind, without her running a check or remembering to look again.",
          "I handed off to Saile and Subhayu before the release, and the feature is now live. When I reviewed it with Luis, he said it covered both single and multiple unused variables and looked complete. Z Open Editor runs on customers' own systems, so IBM doesn't track usage.",
        ],
      },
      {
        type: "text",
        label: "Key learnings",
        content: [
          "**Use AI to move fast, but review every output**",
          "Working with AI let me show my team something visual quickly, especially on a time constraint. But every output still needed my judgment: whether it fit how developers actually work, whether it would feel natural in VS Code, and whether the wording was clear.",
          "**Understand the problem before jumping into solutions**",
          "When I first saw the brief, I went straight to ideating because I thought its research was enough. Hetal told me to step back and understand the problem myself first. That research showed me two groups of users with different needs that I hadn't known from the brief.",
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
