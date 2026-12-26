// Every user-facing string lives here, once per language. Season names are not
// translated (ADR 0002): keep them out of these tables or write them in English.
export const LANGUAGES = ["vi", "en"] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = "vi";

export const messages = {
  vi: {
    "home.tagline": "Gợi ý trang phục hợp với mùa màu cá nhân của bạn",
    "start.title": "Tìm mùa màu cá nhân của bạn",
    "start.selfie": "Dùng ảnh selfie",
    "start.quiz": "Trả lời 5 câu hỏi thay thế",
    "selfie.title": "Tìm mùa màu từ ảnh selfie",
    "selfie.consent":
      "Chúng tôi chỉ lưu 3 chấm màu từ ảnh của bạn, không bao giờ lưu ảnh.",
    "selfie.consentAgree": "Đồng ý và tiếp tục",
    "selfie.tipsTitle": "Mẹo chụp ảnh",
    "selfie.tipDaylight": "Chụp dưới ánh sáng ban ngày, không dùng đèn flash.",
    "selfie.tipNoFilter": "Tắt mọi bộ lọc làm đẹp.",
    "selfie.tipBareFace": "Để mặt mộc, vén tóc khỏi trán và nhìn thẳng.",
    "selfie.takePhoto": "Chụp ảnh",
    "selfie.upload": "Chọn ảnh từ thư viện",
    "selfie.analyzing": "Đang phân tích ảnh ngay trên điện thoại…",
    "selfie.retake": "Chụp lại",
    "selfie.reject.too_dark":
      "Ảnh quá tối. Hãy ra chỗ có ánh sáng ban ngày rồi chụp lại.",
    "selfie.reject.color_cast":
      "Ảnh bị ám màu. Hãy chụp ở nơi có ánh sáng trắng tự nhiên, tránh đèn vàng hoặc đèn màu.",
    "selfie.reject.no_face":
      "Không thấy khuôn mặt. Hãy nhìn thẳng vào camera và để cả mặt trong khung hình.",
    "selfie.reject.several_faces":
      "Có nhiều hơn một khuôn mặt. Hãy chụp một mình.",
    "selfie.reject.too_far": "Khuôn mặt hơi nhỏ. Hãy đưa camera lại gần hơn.",
    "selfie.reject.filter":
      "Ảnh có vẻ đã qua bộ lọc làm đẹp. Hãy tắt bộ lọc và chụp lại.",
    "selfie.unavailable":
      "Điện thoại này chưa hỗ trợ phân tích ảnh, nên bạn hãy trả lời 5 câu hỏi nhé.",
    "common.loading": "Đang tải…",
    "common.error": "Có lỗi xảy ra. Vui lòng thử lại.",
    "quiz.title": "5 câu hỏi để tìm mùa màu của bạn",
    "quiz.submit": "Xem mùa màu của tôi",
    "quiz.vein.question":
      "Mạch máu ở cổ tay bạn có màu gì dưới ánh sáng ban ngày?",
    "quiz.vein.blue_purple": "Xanh dương hoặc tím",
    "quiz.vein.green": "Xanh lá",
    "quiz.vein.mixed": "Lẫn lộn hoặc không rõ",
    "quiz.jewelry.question": "Trang sức nào làm da bạn trông tươi sáng hơn?",
    "quiz.jewelry.silver": "Bạc",
    "quiz.jewelry.gold": "Vàng",
    "quiz.jewelry.both": "Cả hai đều hợp",
    "quiz.sun.question": "Da bạn phản ứng thế nào với nắng?",
    "quiz.sun.burns": "Dễ bị đỏ rát, hiếm khi sạm",
    "quiz.sun.burns_then_tans": "Đỏ rát trước rồi sạm dần",
    "quiz.sun.tans": "Dễ sạm, hiếm khi cháy",
    "quiz.depth.question": "Tóc và mắt tự nhiên của bạn sáng hay tối?",
    "quiz.depth.light": "Sáng (vàng, nâu nhạt, mắt nhạt)",
    "quiz.depth.medium": "Trung bình",
    "quiz.depth.dark": "Tối (đen hoặc nâu đậm)",
    "quiz.contrast.question": "Tóc và mắt nổi bật thế nào so với màu da?",
    "quiz.contrast.low": "Thấp, hòa vào màu da",
    "quiz.contrast.medium": "Vừa",
    "quiz.contrast.high": "Cao, tương phản rõ",
    "choice.title": "Hai mùa rất gần nhau",
    "choice.hint":
      "Câu trả lời của bạn nằm giữa hai mùa này. Chọn mùa bạn thấy hợp hơn.",
    "result.palette": "Bảng màu hợp với bạn",
    "result.avoid": "Màu nên tránh",
    "result.shop": "Mua sắm theo màu của bạn",
    "result.shopSoon": "Sắp ra mắt",
    "result.retake": "Làm lại 5 câu hỏi",
    "language.label": "Ngôn ngữ",
    "language.vi": "Tiếng Việt",
    "language.en": "English",
  },
  en: {
    "home.tagline": "Outfit ideas for your personal color season",
    "start.title": "Find your personal color season",
    "start.selfie": "Use a selfie",
    "start.quiz": "Answer 5 questions instead",
    "selfie.title": "Find your season from a selfie",
    "selfie.consent":
      "We only save 3 color dots from your photo, never the photo itself.",
    "selfie.consentAgree": "Agree and continue",
    "selfie.tipsTitle": "Photo tips",
    "selfie.tipDaylight": "Shoot in daylight, without flash.",
    "selfie.tipNoFilter": "Turn off every beauty filter.",
    "selfie.tipBareFace":
      "Go bare-faced, push hair off your forehead and look straight ahead.",
    "selfie.takePhoto": "Take a photo",
    "selfie.upload": "Choose from gallery",
    "selfie.analyzing": "Analyzing the photo on your phone…",
    "selfie.retake": "Retake",
    "selfie.reject.too_dark":
      "The photo is too dark. Move into daylight and retake it.",
    "selfie.reject.color_cast":
      "The photo has a color cast. Retake it in natural white light, away from yellow or colored lamps.",
    "selfie.reject.no_face":
      "No face found. Look straight at the camera and keep your whole face in frame.",
    "selfie.reject.several_faces":
      "More than one face is in the photo. Retake it on your own.",
    "selfie.reject.too_far":
      "Your face is a bit small. Hold the camera closer.",
    "selfie.reject.filter":
      "The photo looks like it has a beauty filter. Turn it off and retake it.",
    "selfie.unavailable":
      "This phone can't analyze photos, so answer the 5 questions instead.",
    "common.loading": "Loading…",
    "common.error": "Something went wrong. Please try again.",
    "quiz.title": "5 questions to find your color season",
    "quiz.submit": "Show my season",
    "quiz.vein.question": "What color are the veins on your wrist in daylight?",
    "quiz.vein.blue_purple": "Blue or purple",
    "quiz.vein.green": "Green",
    "quiz.vein.mixed": "A mix, or I can't tell",
    "quiz.jewelry.question": "Which jewelry makes your skin look fresher?",
    "quiz.jewelry.silver": "Silver",
    "quiz.jewelry.gold": "Gold",
    "quiz.jewelry.both": "Both suit me",
    "quiz.sun.question": "How does your skin react to the sun?",
    "quiz.sun.burns": "Burns easily, rarely tans",
    "quiz.sun.burns_then_tans": "Burns first, then tans",
    "quiz.sun.tans": "Tans easily, rarely burns",
    "quiz.depth.question": "Are your natural hair and eyes light or dark?",
    "quiz.depth.light": "Light (blond, light brown, pale eyes)",
    "quiz.depth.medium": "Medium",
    "quiz.depth.dark": "Dark (black or deep brown)",
    "quiz.contrast.question":
      "How much do your hair and eyes stand out from your skin?",
    "quiz.contrast.low": "Low, they blend in",
    "quiz.contrast.medium": "Medium",
    "quiz.contrast.high": "High, a clear contrast",
    "choice.title": "Two seasons are very close",
    "choice.hint":
      "Your answers sit between these two seasons. Pick the one that feels more like you.",
    "result.palette": "Your Palette",
    "result.avoid": "Colors to avoid",
    "result.shop": "Shop your colors",
    "result.shopSoon": "Coming soon",
    "result.retake": "Retake the 5 questions",
    "language.label": "Language",
    "language.vi": "Tiếng Việt",
    "language.en": "English",
  },
} as const satisfies Record<Language, Record<string, string>>;

export type MessageKey = keyof (typeof messages)["vi"];
