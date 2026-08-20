import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Plus } from "lucide-react";
import StoryViewer from "./StoryViewer";

export default function StoryBar({ user }) {
  const [stories, setStories] = useState([]);
  const [viewing, setViewing] = useState(null);

  const load = async () => {
    const all = await base44.entities.Story.list("-created_date", 100);
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const fresh = all.filter((s) => new Date(s.created_date).getTime() > cutoff);
    // group by author, keep all stories per author in order
    const byAuthor = new Map();
    fresh.forEach((s) => {
      if (!byAuthor.has(s.author_id)) byAuthor.set(s.author_id, []);
      byAuthor.get(s.author_id).push(s);
    });
    const groups = Array.from(byAuthor.values());
    // put current user first
    groups.sort((a, b) => (a[0].author_id === user.id ? -1 : b[0].author_id === user.id ? 1 : 0));
    setStories(groups);
  };

  useEffect(() => { load(); }, []);

  const markViewed = async (story) => {
    if ((story.viewed_by || []).includes(user.id)) return;
    await base44.entities.Story.update(story.id, { viewed_by: [...(story.viewed_by || []), user.id] });
  };

  const openStory = (group, index = 0) => {
    markViewed(group[index]);
    setViewing({ group, index });
  };

  const addStory = () => openStory([stories.find((g) => g[0].author_id === user.id)?.[0]].filter(Boolean), 0);

  return (
    <>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 py-3 border-b border-white/[0.07]">
        {/* add story */}
        <button onClick={() => setViewing({ group: [{ _new: true }], index: 0 })} className="shrink-0 flex flex-col items-center gap-1">
          <div className="relative">
            {user.avatar_url ? (
              <img src={user.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover" />
            ) : (
              <div className="h-14 w-14 rounded-full bg-white/10 grid place-items-center text-white/60">
                {(user.display_name || user.full_name || "?").charAt(0).toUpperCase()}
              </div>
            )}
            <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-sky-500 border-2 border-black">
              <Plus className="h-3 w-3 text-white" />
            </span>
          </div>
          <span className="text-[10px] text-white/50">Hikayen</span>
        </button>

        {stories.filter((g) => g[0].author_id !== user.id).map((group) => {
          const s = group[0];
          const seen = (s.viewed_by || []).includes(user.id);
          return (
            <button key={s.author_id} onClick={() => openStory(group)} className="shrink-0 flex flex-col items-center gap-1">
              <div className={`rounded-full p-[2px] ${seen ? "bg-white/20" : "bg-gradient-to-tr from-fuchsia-500 via-rose-500 to-amber-400"}`}>
                <div className="rounded-full p-[2px] bg-black">
                  {s.author_avatar ? (
                    <img src={s.author_avatar} alt="" className="h-14 w-14 rounded-full object-cover" />
                  ) : (
                    <div className="h-14 w-14 rounded-full bg-white/10 grid place-items-center text-white/60">
                      {(s.author_name || "?").charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
              <span className="max-w-[64px] truncate text-[10px] text-white/50">{s.author_name}</span>
            </button>
          );
        })}
      </div>

      {viewing && (
        <StoryViewer
          groups={stories}
          initialGroup={viewing.group}
          initialIndex={viewing.index}
          user={user}
          onClose={() => { setViewing(null); load(); }}
          onMarkViewed={markViewed}
        />
      )}
    </>
  );
}