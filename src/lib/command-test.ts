export function inTest() {
  try {
    return (
      typeof window !== "undefined" &&
      window.sessionStorage.getItem("e20e-test") === "1"
    );
  } catch {
    return false;
  }
}
export function previewOnly() {
  if (!inTest()) return false;
  window.alert(
    document.documentElement.lang.startsWith("ar")
      ? "تم التحقق محليًا. لم يُرسل الطلب في وضع الاختبار."
      : "Local check only. No request was sent in test mode.",
  );
  return true;
}
