import { type HttpClient } from "@erp-digital-printing/http";
import { CreateExpense, GetExpenses, GetExpenseById, GetExpenseReportWidgets, GetExpenseAnalyticsSummary, PayExpense, UpdateExpensePaymentMethod, CancelExpense, GetCategoryExpenses, ExportExpenseReport } from "@core/expense/applications/usecases/expense.usecase";
import { ApiExpenseRepository } from "../repositories/expense.repository";

export function createExpenseUseCase(http: HttpClient): CreateExpense {
  const repository = new ApiExpenseRepository(http);
  return new CreateExpense(repository);
}

export function getExpensesUseCase(http: HttpClient): GetExpenses {
  const repository = new ApiExpenseRepository(http);
  return new GetExpenses(repository);
}

export function getExpenseByIdUseCase(http: HttpClient): GetExpenseById {
  const repository = new ApiExpenseRepository(http);
  return new GetExpenseById(repository);
}

export function getExpenseReportWidgetsUseCase(http: HttpClient): GetExpenseReportWidgets {
  const repository = new ApiExpenseRepository(http);
  return new GetExpenseReportWidgets(repository);
}

export function getExpenseAnalyticsSummaryUseCase(http: HttpClient): GetExpenseAnalyticsSummary {
  const repository = new ApiExpenseRepository(http);
  return new GetExpenseAnalyticsSummary(repository);
}

export function payExpenseUseCase(http: HttpClient): PayExpense {
  const repository = new ApiExpenseRepository(http);
  return new PayExpense(repository);
}

export function updateExpensePaymentMethodUseCase(http: HttpClient): UpdateExpensePaymentMethod {
  const repository = new ApiExpenseRepository(http);
  return new UpdateExpensePaymentMethod(repository);
}

export function cancelExpenseUseCase(http: HttpClient): CancelExpense {
  const repository = new ApiExpenseRepository(http);
  return new CancelExpense(repository);
}

export function getCategoryExpensesUseCase(http: HttpClient): GetCategoryExpenses {
  const repository = new ApiExpenseRepository(http);
  return new GetCategoryExpenses(repository);
}

export function exportExpenseReportUseCase(http: HttpClient): ExportExpenseReport {
  const repository = new ApiExpenseRepository(http);
  return new ExportExpenseReport(repository);
}
