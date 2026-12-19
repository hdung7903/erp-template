-- Multi-currency: contracts carry a currency; rates convert it to the VND reporting currency.
CREATE TABLE exchange_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    currency VARCHAR(3) NOT NULL CHECK (currency = UPPER(currency) AND currency <> 'VND'),
    rate_date DATE NOT NULL,
    rate_to_vnd NUMERIC(18, 6) NOT NULL CHECK (rate_to_vnd > 0),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_exchange_rates_currency_date UNIQUE (currency, rate_date)
);

ALTER TABLE client_contracts
    ADD COLUMN currency VARCHAR(3) NOT NULL DEFAULT 'VND' CHECK (currency = UPPER(currency));
