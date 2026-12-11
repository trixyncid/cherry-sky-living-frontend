"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SEGMENT_TRACK, segmentClass } from "@/components/ds/Fields";
import { Icon } from "@/components/shared/Icon";
import {
  AdminCurrencyInput,
  AdminDatePicker,
  AdminField,
  AdminSelect,
  AdminTextarea,
} from "@/features/admin/components/admin-field";
import {
  AdminDetailPage,
  AdminFormActions,
  AdminFormError,
  AdminFormSection,
} from "@/features/admin/components/admin-form-layout";
import { AdminImageGallery } from "@/features/admin/components/admin-image-gallery";
import { useAdminShell } from "@/features/admin/components/admin-shell-context";
import { LedgerPreview } from "@/features/admin/components/form-previews";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { AdminDangerZone } from "@/features/admin/crud/admin-danger-zone";
import {
  useLedgerEntry,
  useLedgerEntryMutations,
} from "@/features/admin/hooks/use-admin-queries";
import { useAttachmentQueue } from "@/features/admin/hooks/use-attachment-queue";
import { useLeaveGuard } from "@/features/admin/hooks/use-leave-guard";
import { getErrorMessage } from "@/features/admin/lib/errors";
import {
  formatIdrInput,
  parseIdrInput,
  toDateInputValue,
} from "@/features/admin/lib/format";
import { stashPendingUploads } from "@/features/admin/lib/pending-uploads";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import { useRouter } from "@/i18n/routing";
import {
  deleteLedgerEntryAttachment,
  uploadLedgerEntryImage,
} from "@/lib/api/admin/attachments";
import { adminKeys } from "@/lib/query/keys";
import type { LedgerEntryType } from "@/lib/types/admin";
import { cn } from "@/lib/utils";

const BASE = "/admin/bookkeeping";

type FormState = {
  type: LedgerEntryType;
  amount: string;
  description: string;
  date: string;
  propertyId: string;
};

const emptyForm: FormState = {
  type: "income",
  amount: "",
  description: "",
  date: toDateInputValue(new Date()),
  propertyId: "",
};

export function LedgerEntryForm({ id }: { id?: string }) {
  const t = useTranslations("admin.crud");
  const tq = useTranslations("admin.mobile.actions");
  const tp = useTranslations("admin.pages.bookkeeping");
  const ta = useTranslations("admin.attachments");
  const router = useRouter();
  const qc = useQueryClient();
  const isEdit = !!id;
  const { properties } = useAdminShell();
  const { data: entry, isLoading } = useLedgerEntry(id ?? "", isEdit);
  const mutations = useLedgerEntryMutations();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);

  const attachments = entry?.attachments ?? [];

  const queue = useAttachmentQueue({
    upload: id ? (file) => uploadLedgerEntryImage(id, file) : null,
    handoffKey: id ? `ledgerEntry:${id}` : undefined,
    onSettled: ({ succeeded, failed, firstError }) => {
      if (succeeded > 0) {
        invalidateEntry();
        showApiSuccess(ta("uploadedCount", { count: succeeded }));
      }
      if (failed > 0) {
        showApiError(firstError, ta("uploadFailedCount", { count: failed }));
      }
    },
  });
  useLeaveGuard(queue.hasUnsent, ta("leaveWarning"));

  // "+ Income" / "+ Expense" buttons preselect the entry type.
  useEffect(() => {
    if (isEdit) return;
    const type = new URLSearchParams(window.location.search).get("type");
    if (type === "income" || type === "expense")
      setForm((f) => (f.type === type ? f : { ...f, type }));
  }, [isEdit]);

  useEffect(() => {
    if (entry) {
      setForm({
        type: entry.type,
        amount: formatIdrInput(entry.amount),
        description: entry.description,
        date: toDateInputValue(entry.date),
        propertyId: entry.propertyId ?? "",
      });
    }
  }, [entry]);

  function invalidateEntry() {
    void qc.invalidateQueries({ queryKey: adminKeys.ledgerEntries.all() });
    if (id) {
      void qc.invalidateQueries({
        queryKey: adminKeys.ledgerEntries.detail(id),
      });
    }
  }

  const isDirty =
    !entry ||
    form.type !== entry.type ||
    parseIdrInput(form.amount) !== entry.amount ||
    form.description !== entry.description ||
    form.date !== toDateInputValue(entry.date) ||
    form.propertyId !== (entry.propertyId ?? "");

  async function handleDeleteAttachment(attachmentId: string) {
    try {
      await deleteLedgerEntryAttachment(attachmentId);
      showApiSuccess(ta("deleted"));
      invalidateEntry();
    } catch (err) {
      showApiError(err, ta("deleteFailed"));
      throw err;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const amount = parseIdrInput(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError(tp("amountRequired"));
      return;
    }

    const payload = {
      type: form.type,
      amount,
      description: form.description.trim(),
      date: form.date,
      propertyId: form.propertyId || null,
    };

    try {
      if (isEdit && id) {
        await mutations.update.mutateAsync({ id, ...payload });
        invalidateEntry();
        showApiSuccess(t("updated"));
      } else {
        // The first photo is saved with the entry; any others upload on the edit page.
        const [proof, ...files] = queue.items.map(({ file }) => file);
        if (!proof) {
          setFormError(tp("proofRequired"));
          return;
        }
        const created = await mutations.create.mutateAsync({
          ...payload,
          file: proof,
        });
        queue.takeAll();
        stashPendingUploads(
          `ledgerEntry:${created.id}`,
          files.map((file) => ({ file })),
        );
        // Back to the list unless photos still have to upload (edit page does that).
        if (files.length > 0) {
          showApiSuccess(ta("savedUploading", { count: files.length }));
          router.replace(`${BASE}/${created.id}/edit`);
        } else {
          showApiSuccess(tp("savedEntry"));
          router.replace(BASE);
        }
        router.refresh();
      }
    } catch (err) {
      const msg = getErrorMessage(err, t("saveFailed"));
      setFormError(msg);
      showApiError(err, t("saveFailed"));
    }
  }

  const pending =
    mutations.create.isPending ||
    mutations.update.isPending ||
    (isEdit && isLoading);

  if (isEdit && isLoading && !entry) {
    return <p className="text-sm text-fg-muted">{t("loading")}</p>;
  }

  const photoCount = attachments.length;
  // Posted from a paid bill: the server refuses edits, so say so up front.
  const fromDeposit = Boolean(entry?.pettyCashDepositId);
  const locked = Boolean(entry?.invoiceId) || fromDeposit;

  return (
    <AdminDetailPage
      section={tp("title")}
      mode={isEdit ? "edit" : "create"}
      backHref={BASE}
      backLabel={t("backToList")}
      title={
        isEdit
          ? entry?.description || t("editTitle")
          : tq(form.type === "expense" ? "recordExpense" : "recordIncome")
      }
      description={isEdit ? tp("editDescription") : tp("formDescription")}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21.5rem]">
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
          <AdminFormError message={formError} />
          {locked ? (
            <p className="flex items-start gap-2 rounded-lg border border-brand-line bg-brand-tint px-4 py-3 text-sm text-fg-2">
              <Icon
                name="lock"
                size={18}
                className="mt-px shrink-0 text-brand"
              />
              {fromDeposit ? tp("lockedDeposit") : tp("lockedBill")}
            </p>
          ) : null}

          <fieldset disabled={locked} className="contents">
            <AdminFormSection
              icon={adminPageIcons.bookkeeping}
              title={tp("detailsTitle")}
              hint={tp("detailsHint")}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField
                  label={tp("entryType")}
                  htmlFor="ledger-type"
                  required
                >
                  {/* Two choices: a toggle, not a dropdown. */}
                  <fieldset
                    id="ledger-type"
                    className={cn(SEGMENT_TRACK, "grid-cols-2")}
                  >
                    <legend className="sr-only">{tp("entryType")}</legend>
                    {(["income", "expense"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={form.type === type}
                        onClick={() => setForm((f) => ({ ...f, type }))}
                        className={segmentClass(form.type === type)}
                      >
                        {tp(type === "income" ? "typeIncome" : "typeExpense")}
                      </button>
                    ))}
                  </fieldset>
                </AdminField>
                <AdminField
                  label={tp("amount")}
                  htmlFor="ledger-amount"
                  required
                >
                  <AdminCurrencyInput
                    id="ledger-amount"
                    required
                    value={form.amount}
                    onValueChange={(amount) =>
                      setForm((f) => ({ ...f, amount }))
                    }
                    placeholder="Rp 0"
                  />
                </AdminField>
                {/* The note is the only record of what this money was for. */}
                <AdminField
                  label={tp("notes")}
                  htmlFor="ledger-description"
                  required
                  className="sm:col-span-2"
                >
                  <AdminTextarea
                    id="ledger-description"
                    required
                    rows={3}
                    maxLength={2000}
                    placeholder={tp("notesPlaceholder")}
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                  />
                </AdminField>
                <AdminField label={tp("date")} htmlFor="ledger-date" required>
                  <AdminDatePicker
                    id="ledger-date"
                    value={form.date}
                    onChange={(date) => setForm((f) => ({ ...f, date }))}
                    placeholder={t("pickDate")}
                  />
                </AdminField>
                <AdminField label={t("property")} htmlFor="ledger-property">
                  <AdminSelect
                    id="ledger-property"
                    value={form.propertyId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, propertyId: e.target.value }))
                    }
                  >
                    <option value="">{tp("noProperty")}</option>
                    {properties.map((property) => (
                      <option key={property.id} value={property.id}>
                        {property.name}
                      </option>
                    ))}
                  </AdminSelect>
                </AdminField>
              </div>
            </AdminFormSection>
          </fieldset>

          {!locked ? (
            <AdminFormActions
              cancelHref={BASE}
              cancelLabel={t("cancel")}
              pending={pending}
              submitDisabled={isEdit && !isDirty}
              dirty={isEdit ? isDirty : undefined}
              submitLabel={isEdit ? tp("saveDetails") : tp("saveAndAddPhotos")}
              pendingLabel={t("saving")}
            />
          ) : null}
          {isEdit && entry && !locked ? (
            <AdminDangerZone
              itemName={entry.description}
              hint={tp("deleteHint")}
              pending={mutations.remove.isPending}
              onDelete={async () => {
                try {
                  await mutations.remove.mutateAsync(entry.id);
                  showApiSuccess(t("deleted"));
                  router.replace(BASE);
                } catch (err) {
                  showApiError(err, t("deleteFailed"));
                }
              }}
            />
          ) : null}
        </form>

        <aside className="space-y-4 lg:sticky lg:top-4">
          <LedgerPreview
            type={form.type}
            amount={parseIdrInput(form.amount) || 0}
            description={form.description}
            date={form.date}
            propertyName={
              properties.find((p) => p.id === form.propertyId)?.name
            }
          />
          <AdminFormSection
            icon="photo_library"
            title={tp("photosTitle")}
            hint={isEdit ? tp("photosHint") : tp("photosHintCreate")}
            headerExtra={
              isEdit && photoCount > 0 ? (
                <span className="shrink-0 rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-fg-2">
                  {ta("fileCount", { count: photoCount })}
                </span>
              ) : null
            }
          >
            <AdminImageGallery
              attachments={attachments}
              queue={queue}
              onDelete={handleDeleteAttachment}
              camera
            />
          </AdminFormSection>
        </aside>
      </div>
    </AdminDetailPage>
  );
}
