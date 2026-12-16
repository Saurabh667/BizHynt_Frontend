import { Link } from "react-router-dom";
import SeoHead from "../components/common/SeoHead";

function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-white px-5 dark:bg-slate-950">
      <SeoHead
        title="Page Not Found"
        description="The requested page on BizHynt could not be found."
        path="/404"
        noIndex
      />
      <div className="text-center">
        <h1 className="text-6xl font-extrabold text-[#0B1528] dark:text-white">
          404
        </h1>

        <p className="mt-3 text-slate-500 dark:text-slate-400">
          Page not found.
        </p>

        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default NotFound;