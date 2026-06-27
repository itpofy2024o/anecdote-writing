export interface PlanType {
    id: number;
    name: string;
    price: number;
}

export interface AuthPlanDetailType {
    planId: number;
    subscriptionId: number;
    preColLim: number;
    ownColLim: number;
    ownWdLim: number;
    name: string;
    price: number;
    ownWdUp: number;
    ownColUp: number;
    preColUp: number;
}