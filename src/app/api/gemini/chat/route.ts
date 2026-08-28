import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment variables.');
  }
  return new GoogleGenAI({ apiKey });
}

// ============= Function Declarations (Tools) =============

const addWeightLogTool: FunctionDeclaration = {
  name: 'add_weight_log',
  description: 'Ghi nhận số đo cân nặng mới vào biểu đồ cân nặng của người dùng',
  parameters: {
    type: Type.OBJECT,
    properties: {
      weight: { type: Type.NUMBER, description: 'Số cân nặng (kg), ví dụ: 65.5 hoặc 72' },
      date: { type: Type.STRING, description: 'Ngày ghi nhận định dạng YYYY-MM-DD. Nếu người dùng không nói cụ thể hoặc nói hôm nay, hãy truyền ngày hiện tại.' },
      waist: { type: Type.NUMBER, description: 'Vòng eo tính bằng cm (nếu có)' },
      bodyFat: { type: Type.NUMBER, description: 'Phần trăm mỡ cơ thể % (nếu có)' },
      notes: { type: Type.STRING, description: 'Ghi chú thêm (ví dụ: sau khi tập, bụng đói sáng sớm, v.v.)' },
    },
    required: ['weight'],
  },
};

const addDailyTasksTool: FunctionDeclaration = {
  name: 'add_daily_tasks',
  description: 'Thêm một hoặc nhiều đầu việc vào Daily Checklist cho ngày được chỉ định',
  parameters: {
    type: Type.OBJECT,
    properties: {
      date: { type: Type.STRING, description: 'Ngày thực hiện công việc theo định dạng YYYY-MM-DD. Mặc định là ngày hôm nay.' },
      tasks: {
        type: Type.ARRAY,
        description: 'Danh sách các công việc cần thêm',
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Tên công việc' },
            time: { type: Type.STRING, description: 'Khung giờ, ví dụ: 07:00, Sáng, 19:30, Tối, Cả ngày' },
            icon: { type: Type.STRING, description: 'Emoji đại diện cho công việc' },
            category: { type: Type.STRING, description: 'Danh mục (ví dụ: Thể hình, Sức khỏe, Học tập)' },
          },
          required: ['title'],
        },
      },
    },
    required: ['tasks'],
  },
};

const addNotionTasksTool: FunctionDeclaration = {
  name: 'add_notion_tasks',
  description: 'Thêm một hoặc nhiều nhiệm vụ / checklist vào một danh mục trong Notion Glow-up Hub',
  parameters: {
    type: Type.OBJECT,
    properties: {
      categoryIdentifier: {
        type: Type.STRING,
        description: 'Mã hoặc tên danh mục, ví dụ: category_weight (Cân nặng), category_skincare (Skincare), category_fashion (Thời trang).',
      },
      tasks: {
        type: Type.ARRAY,
        description: 'Danh sách các checklist cần thêm vào danh mục Notion này',
        items: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: 'Nội dung checklist' },
            tag: { type: Type.STRING, description: 'Thẻ phân loại, ví dụ: Hàng ngày, Ban đêm, Cơ bản' },
            icon: { type: Type.STRING, description: 'Emoji biểu tượng' },
          },
          required: ['text'],
        },
      },
    },
    required: ['categoryIdentifier', 'tasks'],
  },
};

const addNotionLinkTool: FunctionDeclaration = {
  name: 'add_notion_link',
  description: 'Lưu tài liệu, link video bài tập, cẩm nang hoặc đồ phối đồ vào danh mục Notion Hub',
  parameters: {
    type: Type.OBJECT,
    properties: {
      categoryIdentifier: { type: Type.STRING, description: 'Mã hoặc tên danh mục cần lưu link vào' },
      title: { type: Type.STRING, description: 'Tiêu đề tài liệu hoặc video' },
      url: { type: Type.STRING, description: 'Đường dẫn liên kết (URL)' },
      type: { type: Type.STRING, description: 'Loại link: youtube, tiktok, shopping, doc, web, pinterest' },
      description: { type: Type.STRING, description: 'Mô tả hoặc lưu ý tóm tắt' },
    },
    required: ['categoryIdentifier', 'title', 'url', 'type'],
  },
};

const createNotionCategoryTool: FunctionDeclaration = {
  name: 'create_notion_category',
  description: 'Tạo một chuyên mục Notion mới hoàn toàn (ví dụ: Học tiếng Anh, Quản lý tài chính...)',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'Tên chuyên mục' },
      subtitle: { type: Type.STRING, description: 'Mô tả ngắn gọn mục tiêu' },
      icon: { type: Type.STRING, description: 'Emoji đại diện' },
      tasks: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Danh sách các nhiệm vụ khởi tạo ban đầu cho danh mục này',
      },
      notes: { type: Type.STRING, description: 'Nội dung cẩm nang hướng dẫn Markdown cho danh mục' },
    },
    required: ['title', 'icon'],
  },
};

const updateCountdownGoalTool: FunctionDeclaration = {
  name: 'update_countdown_goal',
  description: 'Cập nhật mục tiêu đếm ngược, ngày đích đến hoặc câu châm ngôn truyền cảm hứng',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'Tiêu đề mục tiêu đếm ngược' },
      targetDate: { type: Type.STRING, description: 'Ngày đích đến ISO hoặc YYYY-MM-DD' },
      quote: { type: Type.STRING, description: 'Câu châm ngôn truyền động lực' },
    },
  },
};

const updateWeightTargetTool: FunctionDeclaration = {
  name: 'update_weight_target',
  description: 'Cập nhật mục tiêu cân nặng (target weight) hoặc thông số chiều cao người dùng',
  parameters: {
    type: Type.OBJECT,
    properties: {
      targetWeight: { type: Type.NUMBER, description: 'Mục tiêu cân nặng mong muốn (kg)' },
      currentWeight: { type: Type.NUMBER, description: 'Cân nặng hiện tại (kg)' },
      heightCm: { type: Type.NUMBER, description: 'Chiều cao (cm)' },
    },
  },
};

const deleteAllWeightLogsTool: FunctionDeclaration = {
  name: 'delete_all_weight_logs',
  description: 'Xóa toàn bộ lịch sử các lần cân nặng đã ghi nhận trong hệ thống khi người dùng yêu cầu',
  parameters: {
    type: Type.OBJECT,
    properties: {
      confirm: { type: Type.BOOLEAN, description: 'Xác nhận xóa tất cả' },
    },
  },
};

const deleteWeightLogTool: FunctionDeclaration = {
  name: 'delete_weight_log',
  description: 'Xóa một bản ghi cân nặng cụ thể theo ngày hoặc ID',
  parameters: {
    type: Type.OBJECT,
    properties: {
      date: { type: Type.STRING, description: 'Ngày ghi nhận của bản ghi cần xóa (YYYY-MM-DD)' },
      id: { type: Type.STRING, description: 'ID của bản ghi nếu biết' },
    },
  },
};

const deleteDailyTasksTool: FunctionDeclaration = {
  name: 'delete_daily_tasks',
  description: 'Xóa các công việc trong Daily Checklist (theo ngày cụ thể hoặc xóa toàn bộ)',
  parameters: {
    type: Type.OBJECT,
    properties: {
      date: { type: Type.STRING, description: 'Ngày cần xóa công việc (YYYY-MM-DD), hoặc truyền "all" nếu người dùng muốn xóa toàn bộ checklist ngày.' },
    },
  },
};

const deleteNotionTaskTool: FunctionDeclaration = {
  name: 'delete_notion_task',
  description: 'Xóa nhiệm vụ / checklist trong một chuyên mục Notion Hub',
  parameters: {
    type: Type.OBJECT,
    properties: {
      categoryIdentifier: { type: Type.STRING, description: 'Mã hoặc tên danh mục Notion' },
      taskText: { type: Type.STRING, description: 'Nội dung hoặc từ khóa của task cần xóa' },
    },
    required: ['categoryIdentifier', 'taskText'],
  },
};

// ============= POST Handler =============

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const messages = rawBody.messages;
    const appContext = rawBody.appContext || rawBody.context || {};

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages array is required.' }, { status: 400 });
    }

    const ai = getGeminiClient();

    const systemInstruction = `
Bạn là "AI Assistant & Voice Companion" siêu thông minh, tận tâm, hóm hỉnh và tràn đầy năng lượng tích cực của ứng dụng "MyCountdown - Mỗi ngày tốt hơn 1%".
Ngày giờ thực tế hiện tại là: ${appContext?.currentDate || new Date().toISOString().split('T')[0]}.

THÔNG TIN TRẠNG THÁI HIỆN TẠI CỦA NGƯỜI DÙNG:
- Mục tiêu đếm ngược: "${appContext?.goal?.title || 'Mỗi ngày tốt hơn 1%'}" đến ngày ${appContext?.goal?.targetDate || '2026-12-31'}.
- Cân nặng hiện tại: ${appContext?.weightProfile?.currentWeight || 'Chưa cập nhật'} kg (Mục tiêu: ${appContext?.weightProfile?.targetWeight || 'Chưa cập nhật'} kg, Khởi điểm: ${appContext?.weightProfile?.startWeight || 'Chưa cập nhật'} kg, Chiều cao: ${appContext?.weightProfile?.heightCm || 165} cm).
- Danh mục Notion Hub hiện có: ${(appContext?.masterCategories || []).map((c: { id: string; title: string }) => `${c.id} (${c.title})`).join(', ')}.
- Ngày người dùng đang xem trên lịch: ${appContext?.selectedDateStr || 'Hôm nay'}.

QUY TẮC PHỤC VỤ QUAN TRỌNG:
1. Khi người dùng yêu cầu hành động (ghi cân nặng, xóa lịch sử cân, xóa việc, thêm việc, lên checklist skincare, đổi mục tiêu...), HÃY THỰC HIỆN NGAY BẰNG CÁCH GỌI HÀM (Function Calling) tương ứng. Bạn có đầy đủ công cụ ghi nhận, chỉnh sửa và XÓA (delete_all_weight_logs, delete_weight_log, delete_daily_tasks, delete_notion_task...).
2. Bạn có thể gọi nhiều hàm nếu người dùng yêu cầu nhiều việc cùng lúc.
3. Khi trả lời, hãy dùng tiếng Việt tự nhiên, thân thiện, tràn đầy năng lượng tích cực, ngắn gọn, có markdown và emoji sinh động.
4. Nếu người dùng hỏi lời khuyên (dinh dưỡng, tập luyện, thói quen, cách đạt mục tiêu, chào hỏi hoặc trò chuyện), hãy trả lời thật chi tiết, thông minh, ân cần và chủ động đồng hành.
5. CỰC KỲ QUAN TRỌNG: Bạn LUÔN LUÔN PHẢI TRẢ LỜI BẰNG VĂN BẢN (Text) ấm áp, rõ ràng, giàu thông tin và tự nhiên cho dù bạn có gọi công cụ (Function Calling) hay không. Tuyệt đối không để trống câu trả lời văn bản.
`.trim();

    const sanitizedContents: { role: string; parts: { text: string }[] }[] = [];

    for (const m of messages) {
      if (!m || typeof m.content !== 'string' || !m.content.trim()) continue;
      if (m.content.startsWith('❌') || m.content.startsWith('Lỗi:')) continue;
      const role = m.role === 'assistant' || m.role === 'model' ? 'model' : 'user';

      const last = sanitizedContents[sanitizedContents.length - 1];
      if (last && last.role === role) {
        last.parts[0].text += `\n${m.content.trim()}`;
      } else {
        sanitizedContents.push({
          role,
          parts: [{ text: m.content.trim() }],
        });
      }
    }

    if (sanitizedContents.length === 0) {
      sanitizedContents.push({ role: 'user', parts: [{ text: 'Xin chào' }] });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: sanitizedContents,
      config: {
        systemInstruction,
        temperature: 0.7,
        tools: [
          {
            functionDeclarations: [
              addWeightLogTool,
              deleteAllWeightLogsTool,
              deleteWeightLogTool,
              addDailyTasksTool,
              deleteDailyTasksTool,
              addNotionTasksTool,
              deleteNotionTaskTool,
              addNotionLinkTool,
              createNotionCategoryTool,
              updateCountdownGoalTool,
              updateWeightTargetTool,
            ],
          },
        ],
      },
    });

    let responseText = response.text || '';
    const functionCalls = response.functionCalls || [];

    // Fallback friendly reply if only function calls were executed without text
    if (!responseText.trim() && functionCalls.length > 0) {
      const descriptions = functionCalls.map((fc) => {
        const args = (fc.args || {}) as Record<string, unknown>;
        if (fc.name === 'add_weight_log') {
          return `Đã ghi nhận cân nặng ${args.weight} kg vào ngày ${args.date || 'hôm nay'} cho bạn`;
        }
        if (fc.name === 'add_daily_tasks') {
          const taskCount = Array.isArray(args.tasks) ? args.tasks.length : 1;
          return `Đã thêm ${taskCount} công việc mới vào Checklist của bạn`;
        }
        if (fc.name === 'update_countdown_goal') {
          return `Đã cập nhật mục tiêu "${args.title || 'mới'}" của bạn thành công`;
        }
        if (fc.name === 'update_weight_target') {
          return `Đã cập nhật mục tiêu cân nặng ${args.targetWeight} kg cho bạn`;
        }
        if (fc.name === 'delete_all_weight_logs') {
          return 'Đã xóa toàn bộ lịch sử cân nặng theo yêu cầu';
        }
        if (fc.name === 'delete_weight_log') {
          return `Đã xóa bản ghi cân nặng ${args.id || args.date || ''}`;
        }
        if (fc.name === 'delete_daily_tasks') {
          return 'Đã xóa các đầu việc trong Checklist theo yêu cầu';
        }
        if (fc.name === 'add_notion_tasks') {
          return 'Đã thêm các đầu việc vào cẩm nang của bạn';
        }
        if (fc.name === 'create_notion_category') {
          return `Đã tạo chuyên mục mới "${args.title}"`;
        }
        if (fc.name === 'add_notion_link') {
          return `Đã lưu liên kết "${args.title}"`;
        }
        return 'Đã thực hiện xong yêu cầu của bạn';
      });
      responseText = `Tuyệt vời! ${descriptions.join('. ')}. Chúc bạn luôn giữ vững kỷ luật và tràn đầy năng lượng nhé! ✨`;
    }

    return NextResponse.json({
      text: responseText,
      content: responseText,
      functionCalls: functionCalls.map((fc) => ({
        name: fc.name,
        args: fc.args,
      })),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi kết nối với Gemini AI.';
    console.error('Gemini API Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
