import type { FormEvent } from 'react';
import type { PriorytetZgloszenia, StatusZgloszenia } from '../../domain/enums';
import type { ZgloszenieDto } from '../../domain/types';
import { STATUS_ZGLOSZENIA_META } from '../../i18n/labels';
import { Button } from '../../shared/ui/Button';
import { Field } from '../../shared/ui/Field';
import { Modal } from '../../shared/ui/Modal';
import { Select } from '../../shared/ui/Select';
import { Textarea } from '../../shared/ui/Textarea';
import { DuplicateTargetPicker } from './DuplicateTargetPicker';
import { useChangeStatusForm } from './useChangeStatusForm';

export interface ChangeStatusDialogProps {
    open: boolean;
    onClose: () => void;
    zgloszenie: ZgloszenieDto;
    presetStatus?: StatusZgloszenia;
}

export function ChangeStatusDialog({
                                       open,
                                       onClose,
                                       zgloszenie,
                                       presetStatus,
                                   }: ChangeStatusDialogProps) {
    const form = useChangeStatusForm({
        zgloszenie,
        presetStatus,
        onSuccess: onClose,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.submit();
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Zmiana statusu: ${zgloszenie.numerReferencyjny}`}
            footer={
                <>
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        disabled={form.isPending}
                    >
                        Anuluj
                    </Button>
                    <Button
                        type="submit"
                        form="change-status-form"
                        disabled={form.isPending}
                    >
                        {form.isPending ? 'Zapisywanie…' : 'Zapisz'}
                    </Button>
                </>
            }
        >
            <form
                id="change-status-form"
                onSubmit={handleSubmit}
                noValidate
                className="space-y-4"
            >
                {form.errors.form && (
                    <div
                        role="alert"
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                    >
                        {form.errors.form}
                    </div>
                )}

                <Field
                    id="status-select"
                    label="Nowy status"
                    required
                    error={form.errors.nowyStatus}
                >
                    {form.isStatusLocked ? (
                        <input
                            id="status-select"
                            type="text"
                            readOnly
                            value={STATUS_ZGLOSZENIA_META[form.nowyStatus].label}
                            className="block w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700"
                        />
                    ) : (
                        <Select
                            id="status-select"
                            options={form.statusOptions}
                            value={form.nowyStatus}
                            hasError={Boolean(form.errors.nowyStatus)}
                            onBlur={form.validate}
                            onChange={(event) =>
                                form.changeStatusValue(event.target.value as StatusZgloszenia)
                            }
                        />
                    )}
                </Field>

                {form.showUnitField && (
                    <Field
                        id="jednostka-select"
                        label="Jednostka odpowiedzialna"
                        required
                        error={form.errors.jednostkaSkrot}
                    >
                        <Select
                            id="jednostka-select"
                            placeholder="Wybierz jednostkę…"
                            options={form.unitOptions}
                            value={form.jednostkaSkrot}
                            hasError={Boolean(form.errors.jednostkaSkrot)}
                            onBlur={form.validate}
                            onChange={(event) => form.setJednostkaSkrot(event.target.value)}
                        />
                    </Field>
                )}

                {form.showPriorityField && (
                    <Field
                        id="priorytet-select"
                        label="Priorytet"
                        hint="Wyliczony z wagi wiarygodności i flagi zagrożenia (RB-08); możesz go zmienić"
                        error={form.errors.priorytet}
                    >
                        <Select
                            id="priorytet-select"
                            options={form.priorityOptions}
                            value={form.priorytet}
                            onChange={(event) =>
                                form.setPriorytet(event.target.value as PriorytetZgloszenia)
                            }
                        />
                    </Field>
                )}

                {form.nowyStatus === 'ODRZUCONE' && (
                    <label className="flex items-start gap-2 text-sm text-slate-800">
                        <input
                            type="checkbox"
                            checked={form.czySpam}
                            onChange={(event) => form.setCzySpam(event.target.checked)}
                            className="mt-0.5 rounded border-slate-300"
                        />
                        <span>
                            Oznacz jako spam
                            <span className="block text-xs text-slate-500">
                                Zwiększa licznik odrzuceń za spam autora; przy 3 konto
                                podstawowe zostaje zablokowane.
                            </span>
                        </span>
                    </label>
                )}

                {form.nowyStatus === 'DUPLIKAT' && (
                    <DuplicateTargetPicker
                        currentNumer={zgloszenie.numerReferencyjny}
                        value={form.zgloszenieGlowneNumer}
                        onChange={form.setZgloszenieGlowneNumer}
                        onBlur={form.validate}
                        error={form.errors.zgloszenieGlowneNumer}
                    />
                )}

                <Field
                    id="komentarz-publiczny"
                    label="Komentarz publiczny"
                    required={form.isCommentRequired}
                    hint="Widoczny dla zgłaszającego"
                    error={form.errors.komentarzPubliczny}
                >
                    <Textarea
                        id="komentarz-publiczny"
                        value={form.komentarzPubliczny}
                        hasError={Boolean(form.errors.komentarzPubliczny)}
                        onBlur={form.validate}
                        onChange={(event) => form.setKomentarzPubliczny(event.target.value)}
                        placeholder="Informacja o podjętej decyzji lub przebiegu realizacji…"
                    />
                </Field>

                <Field
                    id="notatka-wewnetrzna"
                    label="Notatka wewnętrzna"
                    hint="Widoczna tylko dla dyspozytorów i służb"
                    error={form.errors.notatkaWewnetrzna}
                >
                    <Textarea
                        id="notatka-wewnetrzna"
                        value={form.notatkaWewnetrzna}
                        hasError={Boolean(form.errors.notatkaWewnetrzna)}
                        onBlur={form.validate}
                        onChange={(event) => form.setNotatkaWewnetrzna(event.target.value)}
                        placeholder="Uwagi operacyjne niewidoczne dla mieszkańca…"
                    />
                </Field>
            </form>
        </Modal>
    );
}