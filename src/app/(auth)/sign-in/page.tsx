import { getAuthMessages, resolveRequestLanguage } from "@/lib/auth/i18n";
import { isAuthErrorCode, sanitizeRedirectPath } from "@/lib/auth/constants";
import { SignInContent } from "./SignInContent";

interface SignInPageProps {
  searchParams?: {
    error?: string;
    next?: string;
  };
}

export function generateMetadata() {
  const lang = resolveRequestLanguage();
  const messages = getAuthMessages(lang);
  return {
    title: messages.metadata.title,
  };
}

export default function SignInPage({ searchParams }: SignInPageProps) {
  const lang = resolveRequestLanguage();
  const messages = getAuthMessages(lang);
  const rawError = searchParams?.error;
  const errorCode = isAuthErrorCode(rawError) ? rawError : null;
  const nextPath = sanitizeRedirectPath(searchParams?.next, "");

  return (
    <SignInContent
      messages={messages}
      errorCode={errorCode}
      nextPath={nextPath || null}
    />
  );
}
