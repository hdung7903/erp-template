package com.hdung7903.erp.modules.billing.controller;

import com.hdung7903.erp.modules.billing.dto.*;
import com.hdung7903.erp.modules.billing.service.BillingService;
import com.hdung7903.erp.modules.billing.service.ExchangeRateService;
import com.hdung7903.erp.modules.billing.service.InvoicePdfService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/billing")
@RequiredArgsConstructor
public class BillingController {

    private final BillingService billingService;
    private final InvoicePdfService invoicePdfService;
    private final ExchangeRateService exchangeRateService;

    @GetMapping("/clients")
    @PreAuthorize("hasAuthority('BILLING_VIEW')")
    public List<ClientDto> clients() {
        return billingService.listClients();
    }

    @PostMapping("/clients")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<ClientDto> createClient(@Valid @RequestBody ClientRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billingService.createClient(request));
    }

    @PutMapping("/clients/{id}")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ClientDto updateClient(@PathVariable UUID id, @Valid @RequestBody ClientRequest request) {
        return billingService.updateClient(id, request);
    }

    @DeleteMapping("/clients/{id}")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<Void> deleteClient(@PathVariable UUID id) {
        billingService.deleteClient(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/contracts")
    @PreAuthorize("hasAuthority('BILLING_VIEW')")
    public List<ContractDto> contracts(@RequestParam(required = false) UUID clientId,
                                       @RequestParam(required = false) UUID projectId) {
        return billingService.listContracts(clientId, projectId);
    }

    @PostMapping("/contracts")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<ContractDto> createContract(@Valid @RequestBody CreateContractRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billingService.createContract(request));
    }

    @DeleteMapping("/contracts/{id}")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<Void> deleteContract(@PathVariable UUID id) {
        billingService.deleteContract(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/contracts/{id}/milestones")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<ContractDto> addMilestone(@PathVariable UUID id,
                                                    @Valid @RequestBody CreateMilestoneRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billingService.addMilestone(id, request));
    }

    @PatchMapping("/milestones/{id}/status")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<Void> milestoneStatus(@PathVariable UUID id, @RequestParam String status) {
        billingService.updateMilestoneStatus(id, status);
        return ResponseEntity.noContent().build();
    }

    @GetMapping(value = "/milestones/{id}/invoice.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @PreAuthorize("hasAuthority('BILLING_VIEW')")
    public ResponseEntity<byte[]> invoice(@PathVariable UUID id) {
        byte[] pdf = invoicePdfService.invoiceForMilestone(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("invoice-" + id.toString().substring(0, 8) + ".pdf").build().toString())
                .contentType(MediaType.APPLICATION_PDF).body(pdf);
    }

    @DeleteMapping("/milestones/{id}")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<Void> deleteMilestone(@PathVariable UUID id) {
        billingService.deleteMilestone(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/profitability")
    @PreAuthorize("hasAuthority('BILLING_VIEW')")
    public List<ProfitabilityDto> profitability() {
        return billingService.profitability();
    }

    @GetMapping("/exchange-rates")
    @PreAuthorize("hasAuthority('BILLING_VIEW')")
    public List<ExchangeRateDto> exchangeRates() {
        return exchangeRateService.list();
    }

    @PostMapping("/exchange-rates")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<ExchangeRateDto> createExchangeRate(@Valid @RequestBody ExchangeRateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(exchangeRateService.create(request));
    }

    @PutMapping("/exchange-rates/{id}")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ExchangeRateDto updateExchangeRate(@PathVariable UUID id, @Valid @RequestBody ExchangeRateRequest request) {
        return exchangeRateService.update(id, request);
    }

    @DeleteMapping("/exchange-rates/{id}")
    @PreAuthorize("hasAuthority('BILLING_MANAGE')")
    public ResponseEntity<Void> deleteExchangeRate(@PathVariable UUID id) {
        exchangeRateService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
