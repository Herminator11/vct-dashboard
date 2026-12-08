"use client";
import { createContext, useContext } from "react";

export const AuthDialogContext = createContext<() => void>(() => {});
export const useAuthDialog = () => useContext(AuthDialogContext);
