export interface DomainEvent {
    readonly dateTimeOccurred: Date,
    getAggregateId(): string
}