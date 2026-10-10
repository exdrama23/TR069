export interface Session {
    id: string;
    userId: string;
    emailHash: string;
    userAgent: string;
    ip: string;
    createdAt: Date;
    refreshedAt: Date;
    tokenVersion: number;
    rememberMe: boolean;
}
