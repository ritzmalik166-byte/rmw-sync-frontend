"use client";

import { useEffect } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { fetchChatOrgUsers } from "@/services/chatApplication";
import { useChatContext } from "./ChatContext";

/** Opens the conversation named in the link (`?user=<id>`), then removes it from the address. */
export default function OpenChatFromLink() {
  const userId = useSearchParams().get("user");
  const orgId = String(useParams()?.org_id ?? "");
  const pathname = usePathname();
  const router = useRouter();
  const { selectChat } = useChatContext();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!userId || !orgId || !token) return;
    let cancelled = false;
    fetchChatOrgUsers(token, orgId)
      .then((users) => {
        if (cancelled) return;
        const user = users.find((u) => String(u.user_id) === userId);
        if (user) {
          selectChat({ user_id: String(user.user_id), user_name: user.user_name, user_profile: user.user_profile, unread_count: 0 });
        }
        router.replace(pathname, { scroll: false });
      })
      .catch(() => {
        /* the chat list still works; the person can be picked there */
      });
    return () => {
      cancelled = true;
    };
  }, [userId, orgId, pathname, router, selectChat]);

  return null;
}
