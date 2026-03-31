// Global API Response Wrapper
export interface ApiResponse<T = any> {
  code?: number;
  message?: string;
  data?: T;
  total?: number; // for pagination
}

// User Model
export interface User {
  user_id: number;
  username: string;
  real_name: string;
  role_name: string;
  role_id: number;
}

export interface AuthPayload {
  token: string;
  user: User;
}

// Customer Model
export interface Customer {
  CustomerID: number;
  Name: string;
  IDCard: string;
  PhoneNumber: string;
  Address: string;
  Status: number;
  RegistrationDate: string;
  CurrentPackageName?: string;
}

// Package Model
export interface Package {
  PackageID: number;
  PackageName: string;
  MonthlyFee: number;
  CallMinutes: number;
  DataGB: number;
  SMSCount: number;
  Description: string;
}

// Bill Model
export interface Bill {
  BillID: number;
  CustomerID: number;
  CustomerName?: string;
  BillMonth: string;
  MonthlyFee: number;
  CallFee: number;
  DataFee: number;
  TotalAmount: number;
  PaymentStatus: number;
  DueDate: string;
}

// Payment Model
export interface Payment {
  PaymentID: number;
  CustomerID: number;
  CustomerName?: string;
  BillID: number;
  PaymentAmount: number;
  PaymentMethod: string;
  PaymentDate: string;
}

// Staff Model
export interface Staff {
  UserID: number;
  Username: string;
  RealName: string;
  Status: number;
  CreateDate: string;
}
