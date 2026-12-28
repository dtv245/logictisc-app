/** Nội dung tờ bảng công: các chuyến, các khoản khác, tổng tiền, chỗ ghi ý kiến và chữ ký. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { useSettlementPeriod } from "@/hooks/settlements/useSettlementPeriod";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import { useSettlementTripNames } from "@/hooks/settlements/useSettlementTripNames";
import type { SettlementTripsResult } from "@/hooks/settlements/useSettlementTrips";
import type { DriverSettlementView, SettlementLineView } from "@/types/settlements/settlement.dto";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { settlementLineDisplay } from "@/utils/settlements/settlementLineDisplay";
import { settlementLineNote } from "@/utils/settlements/settlementRows";

interface SettlementSheetProps {
  others: readonly SettlementLineView[];
  records: SettlementTripsResult;
  settlement: DriverSettlementView;
}

const SIGNERS = ["signDriver", "signPreparer", "signApprover"] as const;

export const SettlementSheet = ({ others, records, settlement }: SettlementSheetProps) => {
  const { i18n, t } = useTranslation();
  const { tenant } = useCurrentTenant();
  const { day, deduction, driver, km, money } = useSettlementText();
  const period = useSettlementPeriod();
  const nameOf = useSettlementTripNames();
  const printedAt = useMemo(() => new Date().toISOString(), []);
  const locale = toIntlLocale(i18n.language);
  const text = (key: string) => t(`driverSettlements.print.${key}`);
  const column = (key: string) => t(`driverSettlements.trips.columns.${key}`);
  const { currency, deductionAmount, grossEarnings, reimbursementAmount, settlementNet } = settlement;
  const kmText = (miles?: number | null) => (miles === null || miles === undefined ? "—" : km(miles));

  return (
    <article className="print-sheet" data-testid="settlement-sheet">
      <header className="print-sheet__header">
        <strong>{tenant?.tenantName}</strong>
        <div className="print-sheet__meta">{text("printedAt")}: {day(printedAt)}</div>
      </header>
      <h1 className="print-sheet__title">{text("title")}</h1>
      <section className="print-sheet__grid">
        <p>{text("driver")}: <strong>{driver(settlement)}</strong></p>
        <p>{text("period")}: {period(settlement)}</p>
        <p className="print-sheet__muted">{text("number")}: {settlement.settlementNumber}</p>
      </section>

      {records.trips.length > 0 ? (
        <>
          <h2>{t("driverSettlements.trips.title")}</h2>
          <table className="print-sheet__table">
            <thead>
              <tr>
                <th>{column("trip")}</th>
                <th>{column("day")}</th>
                <th className="num">{column("planned")}</th>
                <th className="num">{column("actual")}</th>
                <th className="num">{column("paid")}</th>
                <th className="num">{column("pay")}</th>
                <th className="num">{column("extra")}</th>
                <th className="num">{column("total")}</th>
              </tr>
            </thead>
            <tbody>
              {records.trips.map((trip, index) => {
                const { name, route } = nameOf(trip, index);
                return (
                  <tr key={trip.tripId}>
                    <td>{name}{route ? <div className="print-sheet__muted">{route}</div> : null}</td>
                    <td>{day(trip.trip?.completedAt)}</td>
                    <td className="num">{kmText(trip.plannedMiles)}</td>
                    <td className="num">{kmText(trip.actualMiles)}</td>
                    <td className="num">{kmText(trip.paidMiles)}</td>
                    <td className="num">{money(trip.pay, currency)}</td>
                    <td className="num">{money(trip.extraPay, currency)}</td>
                    <td className="num">{money(trip.total, currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : null}

      {others.length > 0 ? (
        <>
          <h2>{t("driverSettlements.others.title")}</h2>
          <table className="print-sheet__table">
            <thead>
              <tr>
                <th>{t("driverSettlements.others.name")}</th>
                <th className="num">{t("driverSettlements.others.quantity")}</th>
                <th className="num">{t("driverSettlements.others.rate")}</th>
                <th className="num">{t("driverSettlements.others.amount")}</th>
              </tr>
            </thead>
            <tbody>
              {others.map((line) => {
                const { quantity, rate } = settlementLineDisplay(line, t, locale);
                const note = settlementLineNote(line, settlement.settlementType);
                return (
                  <tr key={line.id}>
                    <td>
                      {t(`driverSettlements.lines.${line.lineType}`, { defaultValue: line.lineType })}
                      {note ? <div className="print-sheet__muted">{note}</div> : null}
                    </td>
                    <td className="num">{quantity}</td>
                    <td className="num">{rate}</td>
                    <td className="num">{(line.lineClass === "DEDUCTION" ? deduction : money)(line.amount, line.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : null}

      <h2>{t("driverSettlements.totals.title")}</h2>
      <table className="print-sheet__table">
        <tbody>
          <tr><td>{t("driverSettlements.totals.earnings")}</td><td className="num">{money(grossEarnings, currency)}</td></tr>
          <tr><td>{t("driverSettlements.totals.reimbursements")}</td><td className="num">{money(reimbursementAmount, currency)}</td></tr>
          <tr><td>{t("driverSettlements.totals.deductions")}</td><td className="num">{deduction(deductionAmount, currency)}</td></tr>
          <tr><td><strong>{text("sum")}</strong></td><td className="num"><strong>{money(settlementNet, currency)}</strong></td></tr>
        </tbody>
      </table>

      <p>{text("note")}</p>
      <h2>{text("remarks")}</h2>
      <div className="print-sheet__blank" />
      <footer className="print-sheet__signatures">
        {SIGNERS.map((signer) => (
          <div key={signer}><strong>{text(signer)}</strong><span>{text("signHint")}</span></div>
        ))}
      </footer>
    </article>
  );
};
