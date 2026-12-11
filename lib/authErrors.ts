import { isAuthError, isAuthRetryableFetchError } from "@supabase/supabase-js";

// Supabase 인증 에러를 사용자에게 보여줄 한국어 메시지로 바꾼다.
export function getAuthErrorMessage(error: unknown, fallback: string) {
  if (isAuthRetryableFetchError(error)) return "네트워크 연결에 실패했습니다.";

  if (isAuthError(error)) {
    switch (error.code) {
      case "invalid_credentials":
        return "이메일 혹은 비밀번호가 일치하지 않습니다.";
      case "email_not_confirmed":
        return "이메일 인증이 완료되지 않았습니다. 메일함을 확인해 주세요.";
      case "user_already_exists":
      case "email_exists":
        return "이미 사용중인 이메일입니다.";
      case "weak_password":
        return "비밀번호는 6글자 이상이어야 합니다.";
      case "email_address_invalid":
      case "validation_failed":
        return "이메일 형식이 잘못되었습니다.";
      case "over_request_rate_limit":
      case "over_email_send_rate_limit":
        return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
    }
  }

  return fallback;
}
