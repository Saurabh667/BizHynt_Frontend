// import { useCallback, useEffect, useRef, useState } from "react";
// import { Navigate, useNavigate } from "react-router-dom";
// import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
// import { useForm } from "react-hook-form";
// import toast from "react-hot-toast";

// import useAuthStore from "../../store/authStore";
// import logo from "../../assets/logo_transparent.png";
// import quoteSlide from "../../data/slideQuotes.json";

// const slides = quoteSlide;
// const GOOGLE_GSI_SRC = "https://accounts.google.com/gsi/client";

// function GoogleIcon() {
//   return (
//     <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
//       <path
//         fill="#4285F4"
//         d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
//       />
//       <path
//         fill="#34A853"
//         d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
//       />
//       <path
//         fill="#FBBC05"
//         d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
//       />
//       <path
//         fill="#EA4335"
//         d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
//       />
//     </svg>
//   );
// }

// function Login() {
//   const navigate = useNavigate();

//   const {
//     register,
//     handleSubmit,
//     formState: { errors },
//   } = useForm();

//   const { login, googleLogin, loading, token } = useAuthStore();

//   const [showPassword, setShowPassword] = useState(false);
//   const [currentSlide, setCurrentSlide] = useState(0);
//   const [isPaused, setIsPaused] = useState(false);
//   const [googleLoading, setGoogleLoading] = useState(false);
//   const [googleError, setGoogleError] = useState("");
//   const [gisScriptFailed, setGisScriptFailed] = useState(false);
//   const [quoteIndex] = useState(() => Math.floor(Math.random() * slides.length));

//   const googleButtonRef = useRef(null);
//   const googleCallbackRef = useRef(null);
//   const googleInFlightRef = useRef(false);

//   const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
//   const isGoogleConfigured = Boolean(
//     googleClientId && googleClientId !== "your_google_client_id"
//   );
//   const isBusy = loading || googleLoading;

//   const onSubmit = async (data) => {
//     setGoogleError("");
//     try {
//       await login(data);
//       toast.success("Welcome back to BizHynt!");
//       navigate("/admin/dashboard", { replace: true });
//     } catch (error) {
//       toast.error(error.response?.data?.message || "Login failed");
//     }
//   };

//   const handleGoogleCredential = useCallback(
//     async (response) => {
//       if (googleInFlightRef.current) return;

//       const credential = response?.credential;
//       if (!credential) {
//         const msg = "Google sign-in did not return a valid credential.";
//         setGoogleError(msg);
//         toast.error(msg);
//         return;
//       }

//       googleInFlightRef.current = true;
//       setGoogleLoading(true);
//       setGoogleError("");

//       try {
//         const res = await googleLogin(credential);
//         if (res?.isNewUser) {
//           toast.success("Account created! Welcome to BizHynt.");
//         } else {
//           toast.success("Welcome back to BizHynt!");
//         }
//         navigate("/admin/dashboard", { replace: true });
//       } catch (error) {
//         const msg =
//           error.response?.data?.message ||
//           "Google authentication failed. Please try again.";
//         setGoogleError(msg);
//         toast.error(msg);
//       } finally {
//         googleInFlightRef.current = false;
//         setGoogleLoading(false);
//       }
//     },
//     [googleLogin, navigate]
//   );

//   useEffect(() => {
//     googleCallbackRef.current = handleGoogleCredential;
//   }, [handleGoogleCredential]);

//   useEffect(() => {
//     if (!isGoogleConfigured || token) return undefined;

//     let cancelled = false;
//     let pollTimer = null;

//     const renderGoogleButton = () => {
//       const container = googleButtonRef.current;
//       const googleAccountsId = window.google?.accounts?.id;
//       if (cancelled || !container || !googleAccountsId) return false;

//       const availableWidth = container.parentElement?.clientWidth || 340;
//       const buttonWidth = Math.max(220, Math.min(340, Math.floor(availableWidth)));

//       googleAccountsId.initialize({
//         client_id: googleClientId,
//         callback: (res) => googleCallbackRef.current?.(res),
//         ux_mode: "popup",
//         context: "signin",
//       });

//       container.innerHTML = "";
//       googleAccountsId.renderButton(container, {
//         type: "standard",
//         theme: "outline",
//         size: "large",
//         text: "continue_with",
//         shape: "rectangular",
//         logo_alignment: "left",
//         width: buttonWidth,
//       });

//       return true;
//     };

//     if (renderGoogleButton()) {
//       const handleResize = () => renderGoogleButton();
//       window.addEventListener("resize", handleResize);
//       return () => {
//         cancelled = true;
//         window.removeEventListener("resize", handleResize);
//       };
//     }

//     let script = document.querySelector(`script[src="${GOOGLE_GSI_SRC}"]`);
//     if (!script) {
//       script = document.createElement("script");
//       script.src = GOOGLE_GSI_SRC;
//       script.async = true;
//       script.defer = true;
//       document.head.appendChild(script);
//     }

//     const onScriptLoad = () => {
//       if (!cancelled) {
//         setGisScriptFailed(false);
//         renderGoogleButton();
//       }
//     };
//     const onScriptError = () => {
//       if (!cancelled) {
//         setGisScriptFailed(true);
//       }
//     };

//     script.addEventListener("load", onScriptLoad);
//     script.addEventListener("error", onScriptError);

//     let attempts = 0;
//     pollTimer = window.setInterval(() => {
//       attempts += 1;
//       if (renderGoogleButton() || attempts >= 30) {
//         window.clearInterval(pollTimer);
//       }
//     }, 200);

//     const handleResize = () => renderGoogleButton();
//     window.addEventListener("resize", handleResize);

//     return () => {
//       cancelled = true;
//       if (pollTimer) window.clearInterval(pollTimer);
//       script.removeEventListener("load", onScriptLoad);
//       script.removeEventListener("error", onScriptError);
//       window.removeEventListener("resize", handleResize);
//     };
//   }, [googleClientId, isGoogleConfigured, token]);

//   useEffect(() => {
//     if (isPaused) return;

//     const interval = setInterval(() => {
//       setCurrentSlide((prev) => (prev + 1) % slides.length);
//     }, 5000);

//     return () => clearInterval(interval);
//   }, [isPaused]);

//   if (token) {
//     return <Navigate to="/admin/dashboard" replace />;
//   }

//   const quote = slides[quoteIndex];

//   return (
//     <div className="flex min-h-screen items-center justify-center overflow-x-hidden bg-[#F1F4F9] px-4 py-6 font-sans sm:px-6 lg:px-8">
//       {/* Main Login Container */}
//       <div className="mx-auto grid min-h-[660px] w-full max-w-[1100px] overflow-hidden rounded-[28px] bg-white shadow-[0_25px_70px_rgba(11,21,40,0.14)] lg:grid-cols-2 dark:bg-slate-900">
//         {/* =====================================================
//             LEFT SIDE - CAROUSEL
//         ====================================================== */}
//         <div
//           className="relative hidden overflow-hidden bg-[#0B1528] lg:block"
//           onMouseEnter={() => setIsPaused(true)}
//           onMouseLeave={() => setIsPaused(false)}
//         >
//           {slides.map((item, index) => (
//             <img
//               key={`${item.image}-${index}`}
//               src={item.image}
//               alt=""
//               className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
//                 index === currentSlide ? "opacity-100" : "opacity-0"
//               }`}
//             />
//           ))}

//           {/* Dark Navy & Royal Blue gradient */}
//           <div className="absolute inset-0 bg-gradient-to-br from-[#0B1528]/95 via-[#0B1528]/75 to-[#2563EB]/70" />

//           {/* Centered carousel content */}
//           <div className="relative z-10 flex h-full items-center p-10 xl:p-12">
//             <div className="w-full max-w-[480px]">
//               <div className="max-w-[480px]">
//                 <h1 className="font-[Manrope] absolute left-1/2 top-25 -translate-x-1/2 text-[110px] font-black leading-none tracking-tight text-white xl:text-7xl">
//                   BizHynt
//                 </h1>

//                 <div className="absolute bottom-40 left-1/2 w-full max-w-[500px] -translate-x-1/2 px-6 text-center">
//                   <div className="mx-auto mb-5 h-px w-20 bg-[#2563EB]" />

//                   <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">
//                     {quote.tag}
//                   </p>

//                   <p className="mx-auto mt-4 max-w-[430px] text-lg leading-8 text-white/85 xl:text-xl">
//                     {quote.quote}
//                   </p>

//                   <p className="mt-4 text-sm font-medium text-white/55">
//                     — {quote.author}
//                   </p>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* =====================================================
//             RIGHT SIDE - LOGIN & GOOGLE AUTH
//         ====================================================== */}
//         <div className="flex items-center justify-center bg-white px-5 py-8 sm:px-10 sm:py-10 lg:px-12 dark:bg-slate-900">
//           <div className="w-full max-w-[340px]">
//             {/* Logo & Heading */}
//             <div className="mb-6 text-center">
//               <div className="mx-auto mb-4 flex w-full items-center justify-center">
//                 <img
//                   src={logo}
//                   alt="BizHynt Logo"
//                   className="h-auto w-48 max-w-full object-contain sm:w-52"
//                 />
//               </div>

//               <h2 className="font-[Manrope] text-2xl font-extrabold tracking-tight text-[#0B1528] dark:text-white">
//                 Welcome to BizHynt
//               </h2>

//               <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">
//                 Sign in or continue with Google to manage your leads
//               </p>
//             </div>

//             {/* Existing Email + Password Login Form (Preserved for Admin / Super Admin & Existing Users) */}
//             <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
//               {/* Email */}
//               <div>
//                 <label
//                   htmlFor="email"
//                   className="mb-1.5 block text-sm font-semibold text-[#0B1528] dark:text-slate-200"
//                 >
//                   Email Address
//                 </label>

//                 <div className="relative">
//                   <Mail
//                     size={18}
//                     className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
//                   />

//                   <input
//                     id="email"
//                     type="email"
//                     autoComplete="email"
//                     placeholder="Enter your email"
//                     disabled={isBusy}
//                     {...register("email", {
//                       required: "Email is required",
//                       pattern: {
//                         value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
//                         message: "Please enter a valid email address",
//                       },
//                     })}
//                     className={`h-11 w-full rounded-xl border bg-white pl-11 pr-4 text-sm text-[#0B1528] outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:opacity-60 dark:bg-slate-950 dark:text-white ${
//                       errors.email
//                         ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
//                         : "border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/10 dark:border-slate-700"
//                     }`}
//                   />
//                 </div>

//                 {errors.email && (
//                   <p className="mt-1.5 text-xs font-medium text-red-500">
//                     {errors.email.message}
//                   </p>
//                 )}
//               </div>

//               {/* Password */}
//               <div>
//                 <label
//                   htmlFor="password"
//                   className="mb-1.5 block text-sm font-semibold text-[#0B1528] dark:text-slate-200"
//                 >
//                   Password
//                 </label>

//                 <div className="relative">
//                   <LockKeyhole
//                     size={18}
//                     className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
//                   />

//                   <input
//                     id="password"
//                     type={showPassword ? "text" : "password"}
//                     autoComplete="current-password"
//                     placeholder="Enter your password"
//                     disabled={isBusy}
//                     {...register("password", {
//                       required: "Password is required",
//                     })}
//                     className={`h-11 w-full rounded-xl border bg-white pl-11 pr-11 text-sm text-[#0B1528] outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:opacity-60 dark:bg-slate-950 dark:text-white ${
//                       errors.password
//                         ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
//                         : "border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/10 dark:border-slate-700"
//                     }`}
//                   />

//                   <button
//                     type="button"
//                     onClick={() => setShowPassword((prev) => !prev)}
//                     className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
//                     aria-label={showPassword ? "Hide password" : "Show password"}
//                   >
//                     {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
//                   </button>
//                 </div>

//                 {errors.password && (
//                   <p className="mt-1.5 text-xs font-medium text-red-500">
//                     {errors.password.message}
//                   </p>
//                 )}
//               </div>

//               {/* Remember me */}
//               <div className="flex items-center justify-between gap-3">
//                 <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
//                   <input
//                     type="checkbox"
//                     className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
//                   />
//                   Remember me
//                 </label>
//               </div>

//               {/* Submit */}
//               <button
//                 type="submit"
//                 disabled={isBusy}
//                 className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#1D4ED8] focus:outline-none focus:ring-4 focus:ring-[#2563EB]/20 disabled:cursor-not-allowed disabled:opacity-60"
//               >
//                 {loading && !googleLoading ? (
//                   <>
//                     <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
//                     Signing in...
//                   </>
//                 ) : (
//                   "Sign In"
//                 )}
//               </button>
//             </form>

//             {/* Divider */}
//             <div className="my-5 flex items-center gap-3">
//               <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
//               <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
//                 or
//               </span>
//               <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
//             </div>


//             {/* Footer */}
//             <p className="mt-6 text-center text-[11px] text-slate-400">
//               © {new Date().getFullYear()} BizHynt. All rights reserved.
//             </p>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default Login;

import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";

import useAuthStore from "../../store/authStore";
import logo from "../../assets/logo_transparent.png";
import quoteSlide from "../../data/slideQuotes.json";

const slides = quoteSlide;
const GOOGLE_GSI_SRC = "https://accounts.google.com/gsi/client";

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function Login() {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const { login, googleLogin, loading, token } = useAuthStore();

  const [showPassword, setShowPassword] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [gisScriptFailed, setGisScriptFailed] = useState(false);
  const [quoteIndex] = useState(() => Math.floor(Math.random() * slides.length));

  const googleButtonRef = useRef(null);
  const googleCallbackRef = useRef(null);
  const googleInFlightRef = useRef(false);

  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
  const isGoogleConfigured = Boolean(
    googleClientId && googleClientId !== "your_google_client_id"
  );
  const isBusy = loading || googleLoading;

  const onSubmit = async (data) => {
    setGoogleError("");
    try {
      await login(data);
      toast.success("Welcome back to BizHynt!");
      navigate("/admin/dashboard", { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    }
  };

  const handleGoogleCredential = useCallback(
    async (response) => {
      if (googleInFlightRef.current) return;

      const credential = response?.credential;
      if (!credential) {
        const msg = "Google sign-in did not return a valid credential.";
        setGoogleError(msg);
        toast.error(msg);
        return;
      }

      googleInFlightRef.current = true;
      setGoogleLoading(true);
      setGoogleError("");

      try {
        const res = await googleLogin(credential);
        if (res?.isNewUser) {
          toast.success("Account created! Welcome to BizHynt.");
        } else {
          toast.success("Welcome back to BizHynt!");
        }
        navigate("/admin/dashboard", { replace: true });
      } catch (error) {
        const msg =
          error.response?.data?.message ||
          "Google authentication failed. Please try again.";
        setGoogleError(msg);
        toast.error(msg);
      } finally {
        googleInFlightRef.current = false;
        setGoogleLoading(false);
      }
    },
    [googleLogin, navigate]
  );

  useEffect(() => {
    googleCallbackRef.current = handleGoogleCredential;
  }, [handleGoogleCredential]);

  useEffect(() => {
    if (!isGoogleConfigured || token) return undefined;

    let cancelled = false;
    let pollTimer = null;

    const renderGoogleButton = () => {
      const container = googleButtonRef.current;
      const googleAccountsId = window.google?.accounts?.id;
      if (cancelled || !container || !googleAccountsId) return false;

      const availableWidth = container.parentElement?.clientWidth || 340;
      const buttonWidth = Math.max(220, Math.min(340, Math.floor(availableWidth)));

      googleAccountsId.initialize({
        client_id: googleClientId,
        callback: (res) => googleCallbackRef.current?.(res),
        ux_mode: "popup",
        context: "signin",
      });

      container.innerHTML = "";
      googleAccountsId.renderButton(container, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "left",
        width: buttonWidth,
      });

      return true;
    };

    if (renderGoogleButton()) {
      const handleResize = () => renderGoogleButton();
      window.addEventListener("resize", handleResize);
      return () => {
        cancelled = true;
        window.removeEventListener("resize", handleResize);
      };
    }

    let script = document.querySelector(`script[src="${GOOGLE_GSI_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = GOOGLE_GSI_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onScriptLoad = () => {
      if (!cancelled) {
        setGisScriptFailed(false);
        renderGoogleButton();
      }
    };
    const onScriptError = () => {
      if (!cancelled) {
        setGisScriptFailed(true);
      }
    };

    script.addEventListener("load", onScriptLoad);
    script.addEventListener("error", onScriptError);

    let attempts = 0;
    pollTimer = window.setInterval(() => {
      attempts += 1;
      if (renderGoogleButton() || attempts >= 30) {
        window.clearInterval(pollTimer);
      }
    }, 200);

    const handleResize = () => renderGoogleButton();
    window.addEventListener("resize", handleResize);

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
      script.removeEventListener("load", onScriptLoad);
      script.removeEventListener("error", onScriptError);
      window.removeEventListener("resize", handleResize);
    };
  }, [googleClientId, isGoogleConfigured, token]);

  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isPaused]);

  if (token) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const quote = slides[quoteIndex];

  return (
    <div className="flex min-h-screen items-center justify-center overflow-x-hidden bg-[#F1F4F9] px-4 py-6 font-sans sm:px-6 lg:px-8">
      {/* Main Login Container */}
      <div className="mx-auto grid min-h-[660px] w-full max-w-[1100px] overflow-hidden rounded-[28px] bg-white shadow-[0_25px_70px_rgba(11,21,40,0.14)] lg:grid-cols-2 dark:bg-slate-900">
        {/* =====================================================
            LEFT SIDE - CAROUSEL
        ====================================================== */}
        <div
          className="relative hidden overflow-hidden bg-[#0B1528] lg:block"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {slides.map((item, index) => (
            <img
              key={`${item.image}-${index}`}
              src={item.image}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                index === currentSlide ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}

          {/* Dark Navy & Royal Blue gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#0B1528]/95 via-[#0B1528]/75 to-[#2563EB]/70" />

          {/* Centered carousel content */}
          <div className="relative z-10 flex h-full items-center p-10 xl:p-12">
            <div className="w-full max-w-[480px]">
              <div className="max-w-[480px]">
                <h1 className="font-[Manrope] absolute left-1/2 top-25 -translate-x-1/2 text-[110px] font-black leading-none tracking-tight text-white xl:text-7xl">
                  BizHynt
                </h1>

                <div className="absolute bottom-40 left-1/2 w-full max-w-[500px] -translate-x-1/2 px-6 text-center">
                  <div className="mx-auto mb-5 h-px w-20 bg-[#2563EB]" />

                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">
                    {quote.tag}
                  </p>

                  <p className="mx-auto mt-4 max-w-[430px] text-lg leading-8 text-white/85 xl:text-xl">
                    {quote.quote}
                  </p>

                  <p className="mt-4 text-sm font-medium text-white/55">
                    — {quote.author}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================
            RIGHT SIDE - LOGIN & GOOGLE AUTH
        ====================================================== */}
        <div className="flex items-center justify-center bg-white px-5 py-8 sm:px-10 sm:py-10 lg:px-12 dark:bg-slate-900">
          <div className="w-full max-w-[340px]">
            {/* Logo & Heading */}
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex w-full items-center justify-center">
                <img
                  src={logo}
                  alt="BizHynt Logo"
                  className="h-auto w-48 max-w-full object-contain sm:w-52"
                />
              </div>

              <h2 className="font-[Manrope] text-2xl font-extrabold tracking-tight text-[#0B1528] dark:text-white">
                Welcome to BizHynt
              </h2>

              <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">
                Sign in or continue with Google to manage your leads
              </p>
            </div>

            {/* Existing Email + Password Login Form (Preserved for Admin / Super Admin & Existing Users) */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-semibold text-[#0B1528] dark:text-slate-200"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    disabled={isBusy}
                    {...register("email", {
                      required: "Email is required",
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: "Please enter a valid email address",
                      },
                    })}
                    className={`h-11 w-full rounded-xl border bg-white pl-11 pr-4 text-sm text-[#0B1528] outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:opacity-60 dark:bg-slate-950 dark:text-white ${
                      errors.email
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
                        : "border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/10 dark:border-slate-700"
                    }`}
                  />
                </div>

                {errors.email && (
                  <p className="mt-1.5 text-xs font-medium text-red-500">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-semibold text-[#0B1528] dark:text-slate-200"
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    disabled={isBusy}
                    {...register("password", {
                      required: "Password is required",
                    })}
                    className={`h-11 w-full rounded-xl border bg-white pl-11 pr-11 text-sm text-[#0B1528] outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:opacity-60 dark:bg-slate-950 dark:text-white ${
                      errors.password
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
                        : "border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/10 dark:border-slate-700"
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {errors.password && (
                  <p className="mt-1.5 text-xs font-medium text-red-500">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Remember me */}
              <div className="flex items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  Remember me
                </label>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isBusy}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white shadow-lg shadow-[#2563EB]/25 transition hover:bg-[#1D4ED8] focus:outline-none focus:ring-4 focus:ring-[#2563EB]/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && !googleLoading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                or
              </span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>

            {/* Continue with Google */}
            <div className="space-y-2.5">
              {isGoogleConfigured && !gisScriptFailed ? (
                <div className="relative flex w-full justify-center overflow-hidden">
                  <div
                    ref={googleButtonRef}
                    className={`flex min-h-[44px] w-full items-center justify-center transition-opacity ${
                      isBusy ? "pointer-events-none opacity-50" : "opacity-100"
                    }`}
                  />
                  {googleLoading && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg bg-white/85 text-sm font-semibold text-[#0B1528] dark:bg-slate-900/85 dark:text-white">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB]/30 border-t-[#2563EB]" />
                      Signing in with Google...
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    const msg = gisScriptFailed
                      ? "Unable to load Google Sign-In. Please check your network or disable blockers and refresh."
                      : "Google Sign-In is not configured yet. Please set VITE_GOOGLE_CLIENT_ID.";
                    setGoogleError(msg);
                    toast.error(msg);
                  }}
                  className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#0B1528] shadow-xs transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800"
                >
                  <GoogleIcon />
                  Continue with Google
                </button>
              )}

              {googleError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-center text-xs font-medium text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
                >
                  {googleError}
                </p>
              )}
            </div>

            {/* New user note */}
            <div className="mt-5 border-t border-slate-200 pt-4 text-center dark:border-slate-700">
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                New to BizHynt? Use <span className="font-semibold text-[#0B1528] dark:text-slate-200">Continue with Google</span> above to create your workspace account automatically.
              </p>
            </div>

            {/* Footer */}
            <p className="mt-6 text-center text-[11px] text-slate-400">
              © {new Date().getFullYear()} BizHynt. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;