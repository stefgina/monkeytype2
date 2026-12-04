import { format } from "date-fns/format";
import { JSXElement, Show } from "solid-js";

import {
  lastSyncedAt,
  signInMt2WithGoogle,
  signOutMt2Cloud,
  syncError,
  syncMt2Now,
  syncStatus,
  syncUser,
} from "../../mt2/cloud-sync";
import { isMt2CloudConfigured } from "../../mt2/firebase-sync-config";
import { syncAllPersonalBestsToLeaderboard } from "../../mt2/leaderboard";
import { mt2Account, updateAccountProfile } from "../../mt2/store";
import { hideModal } from "../../states/modals";
import { AnimatedModal } from "../common/AnimatedModal";
import { Button } from "../common/Button";

export function SyncModal(): JSXElement {
  const configured = () => isMt2CloudConfigured();
  const user = () => syncUser();
  const status = () => syncStatus();

  return (
    <AnimatedModal id="Mt2Sync" modalClass="max-w-md">
      <div class="flex flex-col gap-4">
        <div class="flex items-center justify-between">
          <div class="text-2xl text-sub">
            {user() !== null ? "account" : "sign in"}
          </div>
          <Show when={user() !== null}>
            <span class="inline-flex items-center gap-1.5 text-xs text-sub">
              <span class="inline-block h-2 w-2 rounded-full bg-main"></span>
              <span>
                {status() === "syncing"
                  ? "syncing..."
                  : status() === "error"
                    ? "sync error"
                    : "synced"}
              </span>
            </span>
          </Show>
        </div>

        <Show
          when={configured()}
          fallback={
            <div class="flex flex-col gap-2 text-xs text-sub">
              <p class="text-text">
                Cloud sync is not configured yet. Your{" "}
                {mt2Account.keyboards.length} keyboards and{" "}
                {mt2Account.sessions.length} tests are safely saved in this
                browser.
              </p>
            </div>
          }
        >
          <Show
            when={user()}
            fallback={
              <div class="flex flex-col gap-3">
                <p class="text-xs text-sub">
                  Sign in to sync your keyboards ({mt2Account.keyboards.length})
                  &amp; scores ({mt2Account.sessions.length}) across machines
                  and register your personal bests on the leaderboard.
                </p>

                <Button
                  variant="button"
                  class="w-full justify-center gap-2.5 py-2.5 text-sm"
                  fa={{
                    variant: "brand",
                    icon: "fa-google",
                    fixedWidth: true,
                  }}
                  text="continue with google"
                  onClick={() => {
                    void signInMt2WithGoogle().then((ok) => {
                      if (ok) hideModal("Mt2Sync");
                    });
                  }}
                />

                <Show when={syncError()}>
                  {(err) => <p class="text-xs text-error">{err()}</p>}
                </Show>
              </div>
            }
          >
            {(u) => (
              <div class="flex flex-col gap-4">
                <div class="flex flex-col gap-1 rounded-(--roundness) bg-sub-alt/60 px-3.5 py-3 text-xs">
                  <span class="text-sm text-text">
                    {u().displayName ?? u().email ?? "Signed in"}
                  </span>
                  <Show when={u().email}>
                    {(e) => <span class="text-sub">{e()}</span>}
                  </Show>
                  <span class="mt-1 text-sub">
                    {mt2Account.keyboards.length} keyboards ·{" "}
                    {mt2Account.sessions.length} tests synced
                    <Show when={lastSyncedAt()}>
                      {(ts) => ` · last ${format(ts(), "HH:mm:ss")}`}
                    </Show>
                  </span>
                </div>

                <label class="flex flex-col gap-1 text-xs text-sub">
                  <span>leaderboard name</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={
                      mt2Account.username === "stefgina" ||
                      mt2Account.username === "guest"
                        ? (u().displayName ?? u().email?.split("@")[0] ?? "")
                        : mt2Account.username
                    }
                    onChange={(e) => {
                      const val = e.currentTarget.value.trim().slice(0, 24);
                      if (val.length > 0) {
                        updateAccountProfile(val, mt2Account.bio);
                        void syncAllPersonalBestsToLeaderboard(true);
                      }
                    }}
                    placeholder="display name on leaderboard..."
                    class="rounded-(--roundness) bg-sub-alt px-3 py-2 text-sm text-text outline-none focus:ring-1 focus:ring-main"
                  />
                </label>

                <Show when={syncError()}>
                  {(err) => <p class="text-xs text-error">{err()}</p>}
                </Show>

                <div class="grid grid-cols-2 gap-2">
                  <Button
                    variant="button"
                    class="justify-center py-2 text-xs"
                    fa={{
                      icon: "fa-sync-alt",
                      spin: status() === "syncing",
                      fixedWidth: true,
                    }}
                    text="sync now"
                    disabled={status() === "syncing"}
                    onClick={() => void syncMt2Now()}
                  />
                  <Button
                    variant="button"
                    class="justify-center py-2 text-xs hover:text-error"
                    fa={{ icon: "fa-sign-out-alt", fixedWidth: true }}
                    text="sign out"
                    onClick={() => {
                      void signOutMt2Cloud().then(() => {
                        hideModal("Mt2Sync");
                      });
                    }}
                  />
                </div>
              </div>
            )}
          </Show>
        </Show>
      </div>
    </AnimatedModal>
  );
}
