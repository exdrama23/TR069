import CpeTemplate from './template.model';
import logger from '../../core/logger/logger';
import type { CreateTemplateInput, UpdateTemplateInput } from './dto/template.schema';

export class TemplateService {
  /**
   * Constrói a configuração final substituindo as variáveis dinâmicas
   */
  static async buildConfig(templateId: string, dynamicVariables: Record<string, unknown>) {
    const template = await CpeTemplate.findById(templateId);
    if (!template) {
      throw new Error('Template não encontrado');
    }

    // 1. Validar se todas as variáveis obrigatórias foram fornecidas
    const missingVars = template.requiredVariables.filter(v => !(v in dynamicVariables));
    if (missingVars.length > 0) {
      throw new Error(`Variáveis obrigatórias ausentes: ${missingVars.join(', ')}`);
    }

    // 2. Processar o parse das tags {{variavel}}
    // Convertemos para string para fazer o replace global e depois voltamos para objeto
    let parametersStr = JSON.stringify(template.parameters);
    
    for (const [key, value] of Object.entries(dynamicVariables)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      parametersStr = parametersStr.replace(regex, String(value));
    }

    // Verificar se restou alguma tag não preenchida
    const remainingTags = parametersStr.match(/{{[a-zA-Z0-9_]+}}/g);
    if (remainingTags) {
      logger.warn({ templateId, remainingTags }, 'Algumas tags não foram substituídas no template');
    }

    return {
      template,
      parsedParameters: JSON.parse(parametersStr) as Record<string, string | number | boolean>
    };
  }

  static async createTemplate(data: CreateTemplateInput) {
    const template = new CpeTemplate(data as Record<string, unknown>);
    return await template.save();
  }

  static async listTemplates() {
    return await CpeTemplate.find().sort({ name: 1 });
  }

  static async updateTemplate(id: string, data: UpdateTemplateInput) {
    return await CpeTemplate.findByIdAndUpdate(id, data as Record<string, unknown>, { new: true, runValidators: true });
  }

  static async deleteTemplate(id: string) {
    return await CpeTemplate.findByIdAndDelete(id);
  }
}
