import PageHeader from "./PageHeader";
import "./PageNotice.css";

export default function PageNotice({ title, message }) {
  return (
    <section className="page-notice">
      <PageHeader title={title} />
      <p role="status">{message}</p>
    </section>
  );
}
