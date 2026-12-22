/** Read projection plus a dedicated pending cancellation, gated with the command surface. */
import { useParams } from "react-router-dom";
import { ResourceShowPage } from "@/components/crud/ResourceShowPage";
import { PaymentCommandForm } from "@/components/payments/PaymentCommandForm";
import { PAYMENT_COMMANDS_RUNTIME_VERIFIED } from "@/api/payments/paymentCommands";
export const PaymentShow = () => { const { id } = useParams(); return <><ResourceShowPage resource="payments" />{PAYMENT_COMMANDS_RUNTIME_VERIFIED && <PaymentCommandForm action="cancel" id={id} />}</>; };
