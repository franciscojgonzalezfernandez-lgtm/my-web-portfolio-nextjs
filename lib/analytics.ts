import { sendGAEvent } from "@next/third-parties/google";

type EventParams = Record<string, string | number | boolean | undefined>;

export function trackEvent(name: string, params?: EventParams) {
  sendGAEvent("event", name, params ?? {});
}

export function trackProjectClick(projectSlug: string, projectType?: string) {
  trackEvent("select_portfolio_project", {
    project_slug: projectSlug,
    project_type: projectType,
  });
}

export function trackExternalClick(label: string, from: string) {
  trackEvent("external_link_click", {
    link_label: label,
    link_from: from,
  });
}

export function trackCvDownload(language?: string) {
  trackEvent("cv_download", {
    language,
  });
}

export function trackVideoEvent(
  name:
    | "video_click"
    | "video_play"
    | "video_pause"
    | "video_progress"
    | "video_complete"
    | "video_unmute",
  params?: EventParams,
) {
  trackEvent(name, params);
}

// Gear app: outfits, single items and the stance switch.
export function trackGear(action: "equip" | "unequip" | "outfit" | "stance", item: string) {
  trackEvent("gear_change", { gear_action: action, gear_item: item });
}

// The "write to me" system notification shown after 90 s on the site.
export function trackContactNudge(action: "shown" | "click" | "dismiss") {
  trackEvent("contact_nudge", { action });
}

// Achievements (components/os/achievements.ts): which one, and how many so far.
export function trackAchievement(id: string, total: number) {
  trackEvent("achievement_unlocked", { achievement_id: id, achievement_total: total });
}
