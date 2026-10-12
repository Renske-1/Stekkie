"use server";

import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { isAllowedPushEndpoint, isValidPushKey } from "@/lib/pushEndpoint";

export async function savePushSubscription(subscription: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { endpoint, keys } = subscription ?? {};
  if (
    typeof endpoint !== "string" ||
    !isAllowedPushEndpoint(endpoint) ||
    typeof keys?.p256dh !== "string" ||
    typeof keys?.auth !== "string" ||
    !isValidPushKey(keys.p256dh) ||
    !isValidPushKey(keys.auth)
  ) {
    throw new Error("Dit apparaat of deze browser wordt niet ondersteund voor meldingen.");
  }

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
    { onConflict: "endpoint" },
  );
  if (error) throw new Error(friendlyError(error));
}

export async function removePushSubscription(endpoint: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) throw new Error(friendlyError(error));
}
