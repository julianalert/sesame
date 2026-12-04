/*
 * Every page folder of the admin space has this file: it is what lets a click
 * in the sidebar answer at once, the page's data streaming in afterwards.
 * Without it, Next.js warns that the navigation blocks.
 */
export { PageSkeleton as default } from "@/components/crm/skeleton";
