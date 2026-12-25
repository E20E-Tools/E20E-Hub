import { adminAr } from "@/lib/admin-workspace-copy";
import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { commandTimeline, commandSave } from "@/lib/command.functions";
import { addRequestReply } from "@/lib/admin.functions";
import {
  type Channel,
  type Ticket,
  type Change,
  timing,
  duplicates,
  brief,
  classify,
  stages,
  changeSchema,
} from "@/lib/command.shared";
import { labels, type Center, type T } from "./command-model";
import type { Go } from "./shell";
export function caseChange(r: Ticket) {
  return changeSchema.parse({
    id: r.id,
    priority: r.priority,
    owner: r.owner,
    stage: r.stage,
    due: r.due ? new Date(r.due).toISOString() : null,
    linked: r.linked,
    revision: r.revision,
    archived: r.archived,
    note: "",
  });
}
export function useSave(t: T) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Change) => commandSave({ data }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success(t(adminAr.Saved_internally, "Saved internally"));
    },
    onError: () =>
      toast.error(
        t(
          adminAr.Save_failed_Refresh_and_check_for_changes,
          "Save failed. Refresh and check for changes.",
        ),
      ),
  });
}
export function Line({
  r,
  t,
  open,
}: {
  r: Ticket | Channel;
  t: T;
  open: () => void;
}) {
  const l = labels(t);
  return (
    <button className="cc-line" onClick={open}>
      <span className="cc-initial">{r.name?.trim()[0] || "•"}</span>
      <span>
        <strong dir="auto">
          {r.name || r.email || t(adminAr.Visitor, "Visitor")}
        </strong>
        <small dir="auto">{r.body}</small>
      </span>
      <span
        className={
          "cc-chip " + ("stage" in r && timing(r).late ? "cc-warn" : "")
        }
      >
        {"stage" in r
          ? timing(r).late
            ? t(adminAr.Overdue, "Overdue")
            : l.stages[stages.indexOf(r.stage)]
          : r.kind === "chat"
            ? t(adminAr.Chat, "Chat")
            : t(adminAr.View, "Offer")}
      </span>
      <time>
        {new Date(r.created).toLocaleDateString(t("ar", "en-GB"), {
          day: "numeric",
          month: "short",
          timeZone: "Asia/Riyadh",
        })}
      </time>
    </button>
  );
}
export function Board({
  items,
  t,
  open,
}: {
  items: Ticket[];
  t: T;
  open: (r: Ticket) => void;
}) {
  const save = useSave(t),
    l = labels(t);
  return (
    <div className="cc-board">
      {stages.map((s, i) => {
        const group = items.filter((x) => x.stage === s);
        return (
          <section
            key={s}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const r = items.find(
                (x) => x.id === e.dataTransfer.getData("application/x-e20e"),
              );
              if (r && s !== r.stage && !save.isPending)
                save.mutate({ ...caseChange(r), stage: s });
            }}
          >
            <h3>
              {l.stages[i]} · {group.length}
            </h3>
            {group.map((r) => (
              <button
                key={r.id}
                draggable
                onDragStart={(e) =>
                  e.dataTransfer.setData("application/x-e20e", r.id)
                }
                onClick={() => open(r)}
              >
                <span
                  className={
                    "cc-chip " +
                    (r.priority >= 2 || timing(r).late ? "cc-warn" : "")
                  }
                >
                  {l.priority[r.priority]} · {l.topics[classify(r.body)]}
                </span>
                <strong>{r.name}</strong>
                <small>{r.body.slice(0, 80)}</small>
                {r.due && <time>{new Date(r.due).toLocaleDateString()}</time>}
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}
export function Detail({
  item: r,
  d,
  t,
  go,
  close,
  open,
}: {
  item: Ticket | Channel;
  d: Center;
  t: T;
  go: Go;
  close: () => void;
  open: (r: Ticket | Channel) => void;
}) {
  const request = "stage" in r ? r : null;
  const [draft, set] = useState(() => (request ? caseChange(request) : null));
  const [reply, write] = useState(""),
    [dirty, touch] = useState(false);
  const lang = t("ar", "en"),
    l = labels(t),
    topic = classify(r.body);
  const presets = [
    t(
      adminAr.Thanks_for_reaching_out_Our_team_will,
      "Thanks for reaching out. Our team will review your request.",
    ),
    t(
      adminAr.Could_you_share_the_steps_and_error,
      "Could you share the steps and error message with private information removed?",
    ),
    t(
      adminAr.What_time_and_group_size_would_work,
      "What time and group size would work for you?",
    ),
    t(
      adminAr.Which_product_and_use_case_would_you,
      "Which product and use case would you like to explore?",
    ),
    t(
      adminAr.What_is_the_project_scope_and_expected,
      "What is the project scope and expected user count?",
    ),
    t(
      adminAr.Which_systems_do_you_need_to_connect,
      "Which systems do you need to connect?",
    ),
    t(
      adminAr.What_outcome_would_you_like_from_the,
      "What outcome would you like from the consultation?",
    ),
  ];
  const save = useSave(t),
    qc = useQueryClient();
  const send = useMutation({
    mutationFn: async () => {
      const result = await addRequestReply({ data: { id: r.id, body: reply } });
      if (!result.ok) throw Error();
    },
    onSuccess: async () => {
      write("");
      await qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success(
        t(adminAr.Reply_recorded_for_customer, "Reply recorded for customer"),
      );
    },
    onError: () => toast.error(t(adminAr.Reply_failed, "Reply failed")),
  });
  const timeline = useQuery({
    queryKey: ["admin", "timeline", r.id],
    queryFn: () => commandTimeline({ data: r.id }),
  });
  const related = [...d.tickets, ...d.channels].filter(
    (x) =>
      r.email &&
      x.email?.toLowerCase() === r.email.toLowerCase() &&
      x.id !== r.id,
  );
  const dup = request ? duplicates(d.tickets, request) : [];
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const discard = () =>
    !save.isPending &&
    !send.isPending &&
    (!(dirty || reply) || confirm(t(adminAr.Discard_draft, "Discard draft?")));
  function update(v: Partial<Change>) {
    if (draft && request) {
      const next = { ...draft, ...v };
      touch(JSON.stringify(next) !== JSON.stringify(caseChange(request)));
      set(next);
    }
  }
  const date = (s: string) => new Date(s).toLocaleString(lang);
  const summary = brief(
    [
      r.body,
      ...(timeline.data ?? [])
        .filter((a) => a.action === "chat" || a.action === "reply")
        .slice(0, 6)
        .reverse()
        .map((a) => a.note),
    ].join(". "),
  );
  return (
    <dialog
      className="cc-dialog"
      aria-label={r.name || r.kind}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (discard()) close();
      }}
    >
      <header>
        <div>
          <h2>{r.name || t(adminAr.Visitor, "Visitor")}</h2>
          <bdi>{r.email}</bdi> · {date(r.created)}
        </div>
        <button
          aria-label={t(adminAr.Close, "Close")}
          onClick={() => discard() && close()}
        >
          ×
        </button>
      </header>
      <section>
        {request && (
          <small>
            {[
              request.company,
              request.phone,
              request.product,
              request.kind,
              request.status,
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        )}
        <p dir="auto">{r.body}</p>
        <div className="cc-note">
          <b>Archi · {l.topics[topic]}</b>
          <p dir="auto">{summary}</p>
        </div>
        {draft && request ? (
          <>
            <h3>
              {t(adminAr.Internal_workflow_only, "Internal workflow only")}
            </h3>
            <div className="cc-fields">
              <label>
                {t(adminAr.Stage, "Stage")}
                <select
                  value={draft.stage}
                  onChange={(e) =>
                    update({ stage: stages[e.target.selectedIndex]! })
                  }
                >
                  {stages.map((v, i) => (
                    <option value={v} key={v}>
                      {l.stages[i]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t(adminAr.Priority, "Priority")}
                <select
                  value={draft.priority}
                  onChange={(e) => update({ priority: +e.target.value })}
                >
                  {l.priority.map((x, i) => (
                    <option value={i} key={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t(adminAr.Owner, "Owner")}
                <select
                  value={draft.owner ?? ""}
                  onChange={(e) => update({ owner: e.target.value || null })}
                >
                  <option value="">
                    {t(adminAr.Unassigned2, "Unassigned")}
                  </option>
                  {d.owners.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.email}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t(adminAr.Follow_up_local_time, "Follow up · local time")}
                <input
                  type="datetime-local"
                  value={
                    draft.due
                      ? new Date(
                          Date.parse(draft.due) -
                            new Date(draft.due).getTimezoneOffset() * 60000,
                        )
                          .toISOString()
                          .slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    update({
                      due: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : null,
                    })
                  }
                />
              </label>
            </div>
            {(dup.length > 0 || draft.linked) && (
              <label>
                {t(
                  adminAr.Link_potential_duplicate,
                  "Link potential duplicate",
                )}
                <select
                  value={draft.linked ?? ""}
                  onChange={(e) => update({ linked: e.target.value || null })}
                >
                  <option value="">—</option>
                  {dup.map((x) => (
                    <option key={x.id} value={x.id}>
                      {date(x.created)} · {x.body.slice(0, 50)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {t(adminAr.Internal_note, "Internal note")}
              <textarea
                maxLength={2000}
                value={draft.note}
                onChange={(e) => update({ note: e.target.value })}
              />
            </label>
            <div className="cc-tools">
              <button
                className="cc-primary"
                disabled={!dirty || save.isPending || !!reply}
                onClick={() => save.mutate(draft, { onSuccess: close })}
              >
                {t(adminAr.Save_workflow, "Save workflow")}
              </button>
              <button
                disabled={dirty || !!reply || save.isPending}
                onClick={() => {
                  if (
                    confirm(
                      t(
                        adminAr.Change_internal_archive_status_only,
                        "Change internal archive status only?",
                      ),
                    )
                  )
                    save.mutate(
                      { ...draft, archived: !draft.archived },
                      { onSuccess: close },
                    );
                }}
              >
                {draft.archived
                  ? t(adminAr.Restore, "Restore")
                  : t(adminAr.Move_to_trash, "Move to trash")}
              </button>
            </div>
            {!draft.archived && (
              <>
                <h3>{t(adminAr.Customer_reply, "Customer reply")}</h3>
                <select
                  aria-label={t(adminAr.Templates, "Templates")}
                  value=""
                  onChange={(e) => write(e.target.value)}
                >
                  <option value="">
                    {t(adminAr.Use_template, "Use template")}
                  </option>
                  {presets.map((x, i) => (
                    <option key={x} value={x}>
                      {l.topics[i]} · {x}
                    </option>
                  ))}
                </select>
                <textarea
                    disabled={send.isPending}
                    aria-label={t(adminAr.Draft_reply, "Draft reply")}
                  maxLength={5000}
                  value={reply}
                  onChange={(e) => write(e.target.value)}
                />
                <div className="cc-tools">
                  <button onClick={() => write(presets[topic]!)}>
                    {t(adminAr.Suggest_reply, "Suggest reply")}
                  </button>
                  <button
                    disabled={dirty || !reply.trim() || send.isPending}
                    className="cc-primary"
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            adminAr.Send_this_reply_to_the_customer,
                            "Send this reply to the customer?",
                          ),
                        )
                      )
                        send.mutate();
                    }}
                  >
                    {t(adminAr.Send_reply, "Send reply")}
                  </button>
                </div>
                <small>
                  {t(
                    adminAr.Clear_the_draft_to_save_internal_changes,
                    "Clear the draft to save internal changes. No automatic replies.",
                  )}
                </small>
              </>
            )}
          </>
        ) : (
          <button
            onClick={() =>
              go("customers", r.kind === "chat" ? "conversations" : "offers")
            }
          >
            {t(adminAr.Open_channel, "Open channel")}
          </button>
        )}
        <details open>
          <summary>
            {t(adminAr.Same_email_history, "Same email history")} ·{" "}
            {related.length}
          </summary>
          {related.map((x) => (
            <Line key={x.id} r={x} t={t} open={() => discard() && open(x)} />
          ))}
        </details>
        <h3>{t(adminAr.Timeline, "Timeline")}</h3>
        {timeline.isError && (
          <p role="alert">
            {t(adminAr.Timeline_unavailable, "Timeline unavailable")}
          </p>
        )}
        {timeline.data?.map((x, i) => (
          <div key={i} className="cc-entry">
            <time>
              {date(x.at)} · {x.actor}
            </time>
            <p>{x.action}</p>
            {x.note && <p dir="auto">{x.note}</p>}
          </div>
        ))}
        <small>
          {date(r.created)} · {r.id}
        </small>
      </section>
    </dialog>
  );
}
