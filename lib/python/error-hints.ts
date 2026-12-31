/**
 * Translates common Python tracebacks into clear, friendly Vietnamese hints for grades 6-9.
 */
export function getVietnamesePythonErrorHint(stderr: string | null | undefined): string | null {
  if (!stderr || !stderr.trim()) return null;

  if (stderr.includes("EOFError")) {
    return "Chương trình có dùng lệnh input() nhưng hết dữ liệu đầu vào. Hãy nhập dữ liệu vào ô 'Dữ liệu đầu vào (Input)' (mỗi dòng 1 giá trị) rồi bấm Chạy lại nhé!";
  }
  if (stderr.includes("IndentationError") || stderr.includes("TabError")) {
    return "Lỗi thụt lề (IndentationError): Các dòng bên trong if / for / while / def cần thụt vào đúng 4 dấu cách đều nhau.";
  }
  if (stderr.includes("SyntaxError")) {
    return "Lỗi cú pháp (SyntaxError): Kiểm tra lại dấu hai chấm (:) cuối dòng if/for/while/def, dấu ngoặc đơn () hoặc dấu nháy chuỗi \"\" chưa đóng.";
  }
  if (stderr.includes("NameError")) {
    const match = stderr.match(/name '([^']+)' is not defined/);
    if (match?.[1]) {
      return `Lỗi tên biến/hàm (NameError): '${match[1]}' chưa được khai báo hoặc bị gõ sai chính tả (Python phân biệt chữ HOA và chữ thường).`;
    }
    return "Lỗi tên biến/hàm (NameError): Em dùng một biến hoặc tên hàm chưa được khai báo trước đó.";
  }
  if (stderr.includes("ZeroDivisionError")) {
    return "Lỗi chia cho 0 (ZeroDivisionError): Số chia đang bằng 0. Em hãy kiểm tra lại phép chia (/, //, %).";
  }
  if (stderr.includes("ValueError")) {
    return "Lỗi giá trị (ValueError): Dữ liệu nhập vào không thể chuyển sang kiểu mong muốn (ví dụ nhập chữ vào int(input())).";
  }
  if (stderr.includes("TypeError")) {
    return "Lỗi kiểu dữ liệu (TypeError): Không thể ghép trực tiếp chữ (str) với số (int/float) bằng dấu +, hoặc gọi hàm sai số lượng tham số.";
  }
  if (stderr.includes("IndexError")) {
    return "Lỗi chỉ số (IndexError): Em đang truy cập vị trí vượt quá độ dài của danh sách (list) hoặc chuỗi (str). Nhớ rằng chỉ số bắt đầu từ 0.";
  }
  if (stderr.includes("KeyError")) {
    return "Lỗi khóa từ điển (KeyError): Khóa (key) em đang tra cứu không tồn tại trong dict.";
  }
  if (stderr.includes("RecursionError")) {
    return "Lỗi đệ quy quá sâu (RecursionError): Hàm gọi lại chính nó quá nhiều lần (kiểm tra lại điều kiện dừng cơ sở).";
  }
  if (stderr.includes("ModuleNotFoundError")) {
    return "Không tìm thấy thư viện (ModuleNotFoundError): Trên trình duyệt hỗ trợ sẵn thư viện chuẩn Python (math, random, collections, turtle...).";
  }
  return null;
}
