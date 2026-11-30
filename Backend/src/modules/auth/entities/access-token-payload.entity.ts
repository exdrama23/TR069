export interface AccessTokenPayload {
    sub: string;
    email: string;
    emailHash: string;
    tokenVersion: number;
    role: string;
    roleId: string;
    permissions: string[];
    sessionId: string;
}
