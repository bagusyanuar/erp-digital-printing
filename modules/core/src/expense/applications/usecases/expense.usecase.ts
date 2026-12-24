import type { ExpenseRepository, ExpenseReportWidgetsParams, ExpenseReportWidgetsModel, ExpenseAnalyticsSummaryParams, ExpenseAnalyticsSummaryModel, CategoryExpensesParams, ExportExpenseParams, ExportExpenseResult } from "../../domains/repositories/expense.repository";
import type { CreateExpenseInput, ExpenseQueryParams, PayExpenseInput } from "../inputs/expense.input";
import type { ExpenseModel, CategoryExpenseBreakdownModel } from "../../domains/models/expense.model";
import type { PaginatedResponse } from "@core/shared/api/pagination";

export class CreateExpense {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(input: CreateExpenseInput): Promise<ExpenseModel> {
    return await this.expenseRepository.create(input);
  }
}

export class GetExpenses {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(params: ExpenseQueryParams): Promise<PaginatedResponse<ExpenseModel>> {
    return await this.expenseRepository.getExpenses(params);
  }
}

export class GetExpenseById {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(id: string): Promise<ExpenseModel> {
    return await this.expenseRepository.getExpenseById(id);
  }
}

export class GetExpenseReportWidgets {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(params: ExpenseReportWidgetsParams): Promise<ExpenseReportWidgetsModel> {
    return await this.expenseRepository.getExpenseReportWidgets(params);
  }
}

export class GetExpenseAnalyticsSummary {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(params: ExpenseAnalyticsSummaryParams): Promise<ExpenseAnalyticsSummaryModel> {
    return await this.expenseRepository.getExpenseAnalyticsSummary(params);
  }
}

export class PayExpense {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(id: string, input: PayExpenseInput): Promise<void> {
    await this.expenseRepository.pay(id, input);
  }
}

export class UpdateExpensePaymentMethod {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(expenseId: string, paymentId: string, paymentMethod: string): Promise<ExpenseModel> {
    return await this.expenseRepository.updatePaymentMethod(expenseId, paymentId, paymentMethod);
  }
}

export class CancelExpense {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(id: string, reason?: string): Promise<void> {
    await this.expenseRepository.cancel(id, reason);
  }
}

export class GetCategoryExpenses {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(params?: CategoryExpensesParams): Promise<PaginatedResponse<CategoryExpenseBreakdownModel>> {
    return await this.expenseRepository.getCategoryExpenses(params);
  }
}

export class ExportExpenseReport {
  constructor(private readonly expenseRepository: ExpenseRepository) {}

  async execute(params?: ExportExpenseParams): Promise<ExportExpenseResult> {
    return await this.expenseRepository.exportExcel(params);
  }
}
