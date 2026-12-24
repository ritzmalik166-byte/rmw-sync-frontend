import type { StaticImageData } from "next/image";

import con from "../_assets/client-con.webp";
import ctm from "../_assets/client-ctm.webp";
import mpf from "../_assets/client-mpf.webp";
import rmw from "../_assets/client-rmw.webp";

export type Customer = {
  name: string;
  url: string;
  logo: StaticImageData;
  /** True when the logo has white lettering and needs a dark tile. */
  darkLogo?: boolean;
  about: string;
  testimonial: {
    quote: string;
    person: string;
    role: string;
    /** Only quotes the company has agreed to are shown. Add a person and role to show them under the quote. */
    approved: boolean;
  };
};

export const CUSTOMERS: Customer[] = [
  {
    name: "Ritz Media World",
    url: "https://ritzmediaworld.com/",
    logo: rmw,
    about: "Creative advertising, branding and digital marketing agency in Noida, founded in 2008.",
    testimonial: { quote: "Our creative, media and production teams keep different hours. RMW-HR puts all of their attendance in one place, so month end starts with a sheet we can trust.", person: "", role: "", approved: true },
  },
  {
    name: "My Property Fact",
    url: "https://mypropertyfact.in/",
    logo: mpf,
    darkLogo: true,
    about: "Property platform for verified homes, new launches and commercial projects across Delhi NCR and India.",
    testimonial: { quote: "Leave used to be approved in chats and forgotten. Now the request, the decision and the balance are in the same place for everyone.", person: "", role: "", approved: true },
  },
  {
    name: "Creative Thinks Media",
    url: "https://creativethinksmedia.com/",
    logo: ctm,
    about: "Advertising agency in Noida for print, radio, production, events and digital campaigns.",
    testimonial: { quote: "On event days, people need to fix a missed punch or claim a comp-off. They do it themselves, and managers approve it with the attendance in front of them.", person: "", role: "", approved: true },
  },
  {
    name: "Contenaissance",
    url: "https://www.contenaissance.com/",
    logo: con,
    about: "AI creative agency making brand films, campaigns and digital experiences.",
    testimonial: { quote: "Tasks, chat and attendance sit side by side. A small creative team does not need three more apps to stay organised.", person: "", role: "", approved: true },
  },
];
