import type { PlanTemplate } from "@/lib/planner/template-schema";
import { buildPlannerPreview } from "@/lib/planner/transform";
import type { PlannerPreview } from "@/lib/validation/schemas";

export type PlannerTemplateEntry = {
  id: string;
  label: string;
  summary: string;
  horizonWeeks: number;
  plan: PlanTemplate;
};

/**
 * Starter plans written by hand. They are suggestions to edit, not generated
 * output: the planner shows the draft for review before anything is saved.
 */
export const PLAN_TEMPLATES: readonly PlannerTemplateEntry[] = [
  {
    id: "portfolio-site",
    label: "Launch a small portfolio site",
    summary: "Four weeks: a three-page site with two case studies, tested on a phone.",
    horizonWeeks: 4,
    plan: {
      projectName: "Launch a small portfolio site",
      projectDescription:
        "A four-week plan to ship a three-page portfolio with two case studies, then test it on a phone and share it.",
      milestones: [
        {
          title: "Content and structure agreed",
          description: "Pages, copy outline and the two case studies are decided.",
          targetOffsetDays: 7,
        },
        {
          title: "First version live",
          description: "Pages are built and deployed to a preview URL.",
          targetOffsetDays: 18,
        },
        {
          title: "Reviewed and shared",
          description: "Feedback is applied and the link is shared publicly.",
          targetOffsetDays: 28,
        },
      ],
      tasks: [
        {
          title: "Write the one-paragraph introduction",
          description: "Keep it under 80 words and name one concrete result.",
          priority: "high",
          dueOffsetDays: 3,
        },
        {
          title: "Outline both case studies",
          description: "Problem, what was built, outcome, and what to improve.",
          priority: "high",
          dueOffsetDays: 7,
        },
        {
          title: "Build the home and project pages",
          description: "Responsive layout; check at 360px and 1280px widths.",
          priority: "medium",
          dueOffsetDays: 14,
        },
        {
          title: "Deploy a preview and fix broken links",
          description: "",
          priority: "medium",
          dueOffsetDays: 18,
        },
        {
          title: "Ask two people to review on their phones",
          description: "Collect notes on anything unclear or slow.",
          priority: "low",
          dueOffsetDays: 24,
        },
        {
          title: "Apply feedback and publish",
          description: "",
          priority: "medium",
          dueOffsetDays: 28,
        },
      ],
    },
  },
  {
    id: "study-sprint",
    label: "Prepare for an exam in three weeks",
    summary: "Three weeks: cover the syllabus, practise past papers, and revise.",
    horizonWeeks: 3,
    plan: {
      projectName: "Exam preparation sprint",
      projectDescription:
        "A three-week plan to cover the syllabus, practise with past papers, and keep the last days for revision.",
      milestones: [
        {
          title: "Syllabus mapped and scheduled",
          description: "Every topic has a day and a short list of what to cover.",
          targetOffsetDays: 3,
        },
        {
          title: "First pass through all topics",
          description: "Notes exist for every topic, with weak areas marked.",
          targetOffsetDays: 13,
        },
        {
          title: "Revision complete",
          description: "Weak areas are revised and one timed paper is done.",
          targetOffsetDays: 20,
        },
      ],
      tasks: [
        {
          title: "List every topic and weight it by marks",
          description: "Use the syllabus and the last three papers.",
          priority: "high",
          dueOffsetDays: 2,
        },
        {
          title: "Block daily study slots in the calendar",
          description: "",
          priority: "high",
          dueOffsetDays: 3,
        },
        {
          title: "Finish notes for the heaviest topics",
          description: "Short notes and worked examples, not copied text.",
          priority: "high",
          dueOffsetDays: 9,
        },
        {
          title: "Finish notes for the remaining topics",
          description: "",
          priority: "medium",
          dueOffsetDays: 13,
        },
        {
          title: "Do one past paper under exam timing",
          description: "Mark it honestly and list the mistakes.",
          priority: "medium",
          dueOffsetDays: 16,
        },
        {
          title: "Revise the mistake list",
          description: "Redo each missed question without looking at the answer.",
          priority: "medium",
          dueOffsetDays: 20,
        },
      ],
    },
  },
  {
    id: "small-event",
    label: "Organise a small event",
    summary: "Six weeks: venue, speakers, promotion and a day-of checklist.",
    horizonWeeks: 6,
    plan: {
      projectName: "Organise a small event",
      projectDescription:
        "A six-week plan to confirm a venue and speakers, promote the event, and run it from a checklist.",
      milestones: [
        {
          title: "Venue and date confirmed",
          description: "Booking confirmed in writing, with capacity noted.",
          targetOffsetDays: 10,
        },
        {
          title: "Programme and speakers confirmed",
          description: "Each speaker has agreed to a slot and a topic.",
          targetOffsetDays: 21,
        },
        {
          title: "Promotion live",
          description: "Registration page is open and shared.",
          targetOffsetDays: 28,
        },
        {
          title: "Event day run",
          description: "The event happens and a short follow-up is sent.",
          targetOffsetDays: 42,
        },
      ],
      tasks: [
        {
          title: "Shortlist three venues and compare cost and capacity",
          description: "",
          priority: "high",
          dueOffsetDays: 5,
        },
        {
          title: "Book the venue",
          description: "Get the booking and the cancellation terms in writing.",
          priority: "high",
          dueOffsetDays: 10,
        },
        {
          title: "Invite speakers and agree topics",
          description: "",
          priority: "high",
          dueOffsetDays: 18,
        },
        {
          title: "Open a registration page",
          description: "Collect only the details you need.",
          priority: "medium",
          dueOffsetDays: 26,
        },
        {
          title: "Share the event with the first audience",
          description: "",
          priority: "medium",
          dueOffsetDays: 28,
        },
        {
          title: "Prepare the day-of checklist",
          description: "Setup, signage, timing, backup plan.",
          priority: "medium",
          dueOffsetDays: 38,
        },
        {
          title: "Send a thank-you and feedback note",
          description: "",
          priority: "low",
          dueOffsetDays: 42,
        },
      ],
    },
  },
];

export function getPlanTemplate(id: string): PlannerTemplateEntry | undefined {
  return PLAN_TEMPLATES.find((template) => template.id === id);
}

export function buildTemplatePlan(
  template: PlannerTemplateEntry,
  todayIso: string,
): PlannerPreview {
  return buildPlannerPreview(template.plan, todayIso);
}
